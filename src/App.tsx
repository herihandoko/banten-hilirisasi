import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  Database,
  Factory,
  FileText,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  MapPin,
  Maximize2,
  Menu,
  Minimize2,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Sprout,
  Sun,
  TrendingUp,
  Workflow,
  X,
} from 'lucide-react';
import {
  computeDashboardSummary,
  getCategoryShareSeries,
  getCommodityComparisonSeries,
  getFilteredIndustries,
  getHilirisasiTableRows,
  getMonthlyTrendSeries,
  getRegionAggregates,
} from '@/services/hilirisasiService';
import {
  loadCmsDataset,
  saveCmsDataset,
  type CmsDataset,
} from '@/services/cmsStore';
import {
  clearAuthSession,
  getUserInitials,
  isMultiSectorUser,
  loadAuthSession,
  saveAuthSession,
  type AuthUser,
} from '@/services/authStore';
import { type SectorId } from '@/data/sectors';
import {
  loadPortalConfig,
  savePortalConfig,
  type PortalConfig,
} from '@/services/portalStore';
import { canAccessPortalCms, hasPermission, ROLE_META } from '@/services/rbac';
import {
  apiFetchCms,
  apiFetchMarketPrices,
  apiFetchPortal,
  apiLogin,
  apiLogout,
  apiResetPortal,
  apiSaveCms,
  apiSavePortal,
  apiSyncMarketPrices,
  checkApiMode,
  clearAuthToken,
  hasAuthToken,
  loadLocalBapanasSnapshot,
  type ApiMode,
} from '@/services/apiClient';
import type { MarketPricesPayload } from '@/types/marketPrices';
import type { DashboardFilters, NavMenuId, RegionCode } from '@/types/hilirisasi';
import { PemprovLogo } from '@/components/PemprovLogo';
import { BantenLandmarkArt } from '@/components/BantenLandmarkArt';
import { GlobalFilterBar } from '@/components/GlobalFilterBar';
import { OverviewView } from '@/components/views/OverviewView';
import { KomoditasView } from '@/components/views/KomoditasView';
import { ProduksiView } from '@/components/views/ProduksiView';
import { HilirisasiView } from '@/components/views/HilirisasiView';
import { IndustriView } from '@/components/views/IndustriView';
import { PetaView } from '@/components/views/PetaView';
import { LaporanView } from '@/components/views/LaporanView';
import { CmsView } from '@/components/views/CmsView';
import { LoginView } from '@/components/views/LoginView';
import { SectorPortalView, getSectorIcon } from '@/components/views/SectorPortalView';
import { PortalCmsView } from '@/components/views/PortalCmsView';

const DEFAULT_FILTERS: DashboardFilters = {
  year: 2025,
  month: 'all',
  regionCode: 'all',
  commodityId: 'all',
  processedProduct: 'all',
};

interface NavMenuItem {
  id: NavMenuId;
  label: string;
  subtitle: string;
  icon: typeof LayoutDashboard;
}

const PRIMARY_NAV_ITEM: NavMenuItem = {
  id: 'overview',
  label: 'Dashboard Overview',
  subtitle: 'Ringkasan eksekutif & indikator utama',
  icon: LayoutDashboard,
};

const MENU_GROUPS: Array<{
  groupId: string;
  groupLabel: string;
  items: NavMenuItem[];
}> = [
  {
    groupId: 'pangan',
    groupLabel: 'Pangan',
    items: [
      {
        id: 'komoditas',
        label: 'Komoditas Pangan',
        subtitle: '9 komoditas & pohon industri olahan',
        icon: Sprout,
      },
      {
        id: 'produksi',
        label: 'Produksi Pangan',
        subtitle: 'Tren bulanan & neraca surplus-defisit',
        icon: TrendingUp,
      },
    ],
  },
  {
    groupId: 'pengolahan',
    groupLabel: 'Pengolahan',
    items: [
      {
        id: 'hilirisasi',
        label: 'Hilirisasi Pangan',
        subtitle: 'Rantai nilai tambah & potensi ekonomi',
        icon: Workflow,
      },
      {
        id: 'industri',
        label: 'Industri Pengolahan',
        subtitle: 'Kapasitas pabrik & sentra IKM pangan',
        icon: Factory,
      },
    ],
  },
  {
    groupId: 'peta-laporan',
    groupLabel: 'Peta & Laporan',
    items: [
      {
        id: 'peta',
        label: 'Peta Persebaran',
        subtitle: 'Pemetaan geospasial 8 kabupaten/kota',
        icon: MapPin,
      },
      {
        id: 'laporan',
        label: 'Laporan',
        subtitle: 'Sintesis kebijakan & ekspor data',
        icon: FileText,
      },
    ],
  },
  {
    groupId: 'administrasi',
    groupLabel: 'Administrasi',
    items: [
      {
        id: 'cms',
        label: 'Kelola Data (CMS)',
        subtitle: 'Manajemen data produksi, komoditas & industri',
        icon: Database,
      },
    ],
  },
];

const ALL_MENU_ITEMS: NavMenuItem[] = [
  PRIMARY_NAV_ITEM,
  ...MENU_GROUPS.flatMap((g) => g.items),
];

export default function App() {
  const [portalConfig, setPortalConfig] = useState<PortalConfig>(() => loadPortalConfig());
  const [portalCmsOpen, setPortalCmsOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() => loadAuthSession());
  const [activeSector, setActiveSector] = useState<SectorId | null>(() => {
    const initialUser = loadAuthSession();
    if (!initialUser) return null;
    return initialUser.allowedSectors.length === 1 ? initialUser.allowedSectors[0] : null;
  });
  const [sectorMenuOpen, setSectorMenuOpen] = useState(false);
  const [activeMenu, setActiveMenu] = useState<NavMenuId>('overview');
  const [filters, setFilters] = useState<DashboardFilters>(DEFAULT_FILTERS);
  const [dataset, setDataset] = useState<CmsDataset>(() => loadCmsDataset());
  const [inspectedRegion, setInspectedRegion] = useState<RegionCode | 'all'>('KAB_PANDEGLANG');
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('banten_theme') === 'dark';
  });
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    pangan: true,
    pengolahan: true,
    'peta-laporan': true,
    administrasi: true,
  });
  const [apiMode, setApiMode] = useState<ApiMode>('local');
  const [apiModeChecked, setApiModeChecked] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [marketPrices, setMarketPrices] = useState<MarketPricesPayload | null>(null);
  const [isSyncingMarketPrices, setIsSyncingMarketPrices] = useState(false);
  const [marketSyncFeedback, setMarketSyncFeedback] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    checkApiMode().then((mode) => {
      if (!active) return;
      setApiMode(mode);
      if (mode === 'postgres' && !hasAuthToken()) {
        // In server mode sessions live strictly in JS memory, so force real server sign-in.
        clearAuthSession();
        setCurrentUser(null);
        setActiveSector(null);
        setPortalCmsOpen(false);
      } else if (mode === 'local') {
        void loadLocalBapanasSnapshot().then((snapshot) => {
          if (active) setMarketPrices(snapshot);
        });
      }
      setApiModeChecked(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const showSyncError = (message: string) => {
    setSyncError(message);
    window.setTimeout(() => setSyncError(null), 5000);
  };

  const handleUpdatePortalConfig = async (next: PortalConfig) => {
    if (apiMode === 'postgres') {
      try {
        setSyncError(null);
        const saved = await apiSavePortal(next);
        setPortalConfig(saved);
        if (currentUser) {
          const updatedAccount = saved.accounts.find(
            (a) => a.email.toLowerCase() === currentUser.email.toLowerCase()
          );
          if (updatedAccount) {
            setCurrentUser({
              ...currentUser,
              name: updatedAccount.name,
              role: updatedAccount.role,
              roleLabel: updatedAccount.roleLabel,
              unit: updatedAccount.unit,
              allowedSectors: updatedAccount.allowedSectors,
              accessSummary: updatedAccount.accessSummary,
            });
          }
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal menyimpan konfigurasi portal.';
        showSyncError(msg);
      }
      return;
    }

    setPortalConfig(next);
    savePortalConfig(next);
    if (currentUser) {
      const updatedAccount = next.accounts.find(
        (a) => a.email.toLowerCase() === currentUser.email.toLowerCase()
      );
      if (updatedAccount) {
        const refreshedUser: AuthUser = {
          ...currentUser,
          name: updatedAccount.name,
          role: updatedAccount.role,
          roleLabel: updatedAccount.roleLabel,
          unit: updatedAccount.unit,
          allowedSectors: updatedAccount.allowedSectors,
          accessSummary: updatedAccount.accessSummary,
        };
        setCurrentUser(refreshedUser);
        const rememberMe = Boolean(window.localStorage.getItem('banten_hilirisasi_auth_v1'));
        saveAuthSession(refreshedUser, rememberMe);
      }
    }
  };

  const handleResetPortal = async () => {
    if (apiMode !== 'postgres') return;
    try {
      setSyncError(null);
      const saved = await apiResetPortal();
      setPortalConfig(saved);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mereset konfigurasi portal.';
      showSyncError(msg);
    }
  };

  const handleApiLogin = async (email: string, password: string): Promise<string | null> => {
    try {
      setSyncError(null);
      const { user } = await apiLogin(email, password);
      const [serverPortal, serverCms, serverMarket] = await Promise.all([
        apiFetchPortal(),
        apiFetchCms(),
        apiFetchMarketPrices().catch(() => null),
      ]);
      setPortalConfig(serverPortal);
      setDataset(serverCms);
      if (serverMarket) setMarketPrices(serverMarket);
      setCurrentUser(user);
      setActiveSector(user.allowedSectors.length === 1 ? user.allowedSectors[0] : null);
      setPortalCmsOpen(false);
      setSectorMenuOpen(false);
      setActiveMenu('overview');
      return null;
    } catch (err) {
      clearAuthToken();
      return err instanceof Error ? err.message : 'Email atau kata sandi tidak sesuai.';
    }
  };

  const handleLogin = (user: AuthUser, rememberMe: boolean) => {
    saveAuthSession(user, rememberMe);
    setCurrentUser(user);
    setActiveSector(user.allowedSectors.length === 1 ? user.allowedSectors[0] : null);
    setPortalCmsOpen(false);
    setSectorMenuOpen(false);
    setActiveMenu('overview');
  };

  const handleSyncMarketPrices = async () => {
    if (apiMode !== 'postgres') return;
    setIsSyncingMarketPrices(true);
    setMarketSyncFeedback(null);
    try {
      const result = await apiSyncMarketPrices();
      setMarketPrices({
        source: result.source,
        provinceName: result.provinceName,
        levels: result.levels,
        syncMeta: result.syncMeta,
      });
      const okCount = result.syncResult.succeededLevels.length;
      const failCount = result.syncResult.failedLevels.length;
      setMarketSyncFeedback(
        failCount === 0
          ? `Sinkronisasi berhasil untuk ${okCount} level harga dari Panel Harga Bapanas.`
          : okCount > 0
          ? `${okCount} level berhasil diperbarui, ${failCount} level tetap memakai cache terakhir.`
          : 'Server Bapanas sedang tidak dapat dijangkau; menampilkan cache terakhir dari PostgreSQL.'
      );
      window.setTimeout(() => setMarketSyncFeedback(null), 6000);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menyinkronkan harga Bapanas.';
      setMarketSyncFeedback(msg);
      window.setTimeout(() => setMarketSyncFeedback(null), 6000);
    } finally {
      setIsSyncingMarketPrices(false);
    }
  };

  const handleLogout = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // ignore fullscreen exit errors
    }
    if (apiMode === 'postgres') {
      await apiLogout().catch(() => {
        clearAuthToken();
      });
    } else {
      clearAuthSession();
    }
    setCurrentUser(null);
    setActiveSector(null);
    setPortalCmsOpen(false);
    setSectorMenuOpen(false);
    setMobileMenuOpen(false);
  };

  const handleSelectSector = (sectorId: SectorId) => {
    setActiveSector(sectorId);
    setSectorMenuOpen(false);
    setActiveMenu('overview');
  };

  const toggleGroup = (groupId: string) => {
    setExpandedGroups((prev) => ({
      ...prev,
      [groupId]: !prev[groupId],
    }));
  };

  const handleUpdateDataset = async (next: CmsDataset) => {
    if (apiMode === 'postgres') {
      try {
        setSyncError(null);
        const saved = await apiSaveCms(next);
        setDataset(saved);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal menyimpan data CMS ke database.';
        showSyncError(msg);
      }
      return;
    }
    setDataset(next);
    saveCmsDataset(next);
  };

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      localStorage.setItem('banten_theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('banten_theme', 'light');
    }
  }, [isDark]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      setSidebarCollapsed((prev) => !prev);
    }
  };

  const summary = useMemo(() => computeDashboardSummary(filters, dataset), [filters, dataset]);
  const monthlyTrend = useMemo(() => getMonthlyTrendSeries(filters, dataset), [filters, dataset]);
  const commodityStats = useMemo(
    () => getCommodityComparisonSeries(filters, dataset),
    [filters, dataset]
  );
  const categoryStats = useMemo(
    () => getCategoryShareSeries(filters, dataset),
    [filters, dataset]
  );
  const regionStats = useMemo(() => getRegionAggregates(filters, dataset), [filters, dataset]);
  const tableRows = useMemo(() => getHilirisasiTableRows(filters, dataset), [filters, dataset]);
  const filteredIndustries = useMemo(
    () => getFilteredIndustries(filters, dataset),
    [filters, dataset]
  );

  const activeMenuMeta = ALL_MENU_ITEMS.find((m) => m.id === activeMenu) ?? ALL_MENU_ITEMS[0];

  const handleSelectMapRegion = (code: RegionCode) => {
    setInspectedRegion(code);
  };

  const handleToggleRegionFilter = (code: RegionCode) => {
    setInspectedRegion(code);
    setFilters((prev) => ({
      ...prev,
      regionCode: prev.regionCode === code ? 'all' : code,
    }));
  };

  if (!apiModeChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F7FB] dark:bg-[#060E1A]">
        <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Memuat Portal Hilirisasi Provinsi Banten...
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <LoginView
        onLogin={handleLogin}
        onApiLogin={apiMode === 'postgres' ? handleApiLogin : undefined}
        apiMode={apiMode}
        accounts={portalConfig.accounts}
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
      />
    );
  }

  const canViewCms = hasPermission(currentUser.role, 'cms:view', portalConfig.rolePermissions);
  const canCreateCms = hasPermission(currentUser.role, 'cms:create', portalConfig.rolePermissions);
  const canEditCms = hasPermission(currentUser.role, 'cms:edit', portalConfig.rolePermissions);
  const canDeleteCms = hasPermission(currentUser.role, 'cms:delete', portalConfig.rolePermissions);
  const canExportReport = hasPermission(currentUser.role, 'report:export', portalConfig.rolePermissions);
  const canOpenPortalCms = canAccessPortalCms(currentUser.role, portalConfig.rolePermissions);
  const visibleMenuGroups = MENU_GROUPS.filter(
    (g) => g.groupId !== 'administrasi' || canViewCms
  );

  const canSwitchSectors = isMultiSectorUser(currentUser);
  const effectiveSector: SectorId | null = canSwitchSectors
    ? activeSector
    : activeSector ?? currentUser.allowedSectors[0] ?? 'pangan';

  if (canSwitchSectors && !effectiveSector) {
    if (portalCmsOpen && canOpenPortalCms) {
      return (
        <PortalCmsView
          user={currentUser}
          portalConfig={portalConfig}
          isServerMode={apiMode === 'postgres'}
          errorMessage={syncError}
          onUpdateConfig={handleUpdatePortalConfig}
          onResetPortal={apiMode === 'postgres' ? handleResetPortal : undefined}
          onBackToPortal={() => setPortalCmsOpen(false)}
          onLogout={handleLogout}
          isDark={isDark}
          onToggleTheme={() => setIsDark((d) => !d)}
        />
      );
    }

    return (
      <SectorPortalView
        user={currentUser}
        sectors={portalConfig.sectors}
        panganSummary={summary}
        onSelectSector={handleSelectSector}
        onOpenPortalCms={canOpenPortalCms ? () => setPortalCmsOpen(true) : undefined}
        onLogout={handleLogout}
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
      />
    );
  }

  const effectiveActiveMenu: NavMenuId =
    activeMenu === 'cms' && !canViewCms ? 'overview' : activeMenu;

  const currentSectorMeta =
    portalConfig.sectors.find((s) => s.id === (effectiveSector ?? 'pangan')) ??
    portalConfig.sectors[0];

  return (
    <div className="min-h-screen bg-[#F4F7FB] bg-grid-subtle text-slate-900 dark:bg-[#060E1A] dark:text-slate-100 flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sleek Architectural Navy Sidebar */}
      <aside
        className={`sidebar-surface fixed inset-y-0 left-0 z-50 flex flex-col border-r border-white/[0.06] text-slate-100 shadow-[4px_0_24px_-12px_rgba(2,8,20,0.45)] transition-all duration-200 lg:sticky lg:top-0 lg:h-screen lg:shrink-0 print:hidden ${
          sidebarCollapsed ? 'lg:w-[76px]' : 'lg:w-[244px]'
        } ${
          mobileMenuOpen ? 'translate-x-0 w-[244px]' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Header with Conditional Interactive Sector Switcher */}
        <div className={`relative shrink-0 ${sidebarCollapsed ? 'px-3 pt-4 pb-3' : 'px-5 pt-5 pb-4'}`}>
          <div className={`flex items-center ${sidebarCollapsed ? 'justify-center' : 'justify-between gap-2'}`}>
            <div className={`flex items-center overflow-hidden ${sidebarCollapsed ? 'justify-center' : 'gap-2.5'}`}>
              <PemprovLogo className="h-9 w-9 shrink-0" />
              {!sidebarCollapsed && (
                <div className="min-w-0">
                  <div className="font-display truncate text-[14px] font-bold leading-tight tracking-tight text-white">
                    Hilirisasi Banten
                  </div>
                  {canSwitchSectors ? (
                    <button
                      type="button"
                      onClick={() => setSectorMenuOpen((prev) => !prev)}
                      aria-expanded={sectorMenuOpen}
                      aria-haspopup="menu"
                      title="Ganti sektor atau buka Portal Sektor"
                      className="group mt-0.5 inline-flex max-w-full items-center gap-1 rounded-md py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-[#34D399] transition-colors hover:text-emerald-200 cursor-pointer"
                    >
                      <span className="truncate">{currentSectorMeta.name}</span>
                      <ChevronDown
                        className={`h-3 w-3 shrink-0 transition-transform duration-150 ${
                          sectorMenuOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  ) : (
                    <div className="mt-0.5 truncate text-[9.5px] font-semibold uppercase tracking-[0.16em] text-[#34D399]">
                      {currentSectorMeta.name}
                    </div>
                  )}
                </div>
              )}
            </div>

            {!sidebarCollapsed && (
              <>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/10 hover:text-white lg:hidden cursor-pointer"
                  aria-label="Tutup menu navigasi"
                >
                  <X className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSidebarCollapsed(true)}
                  aria-label="Ciutkan sidebar"
                  title="Ciutkan sidebar"
                  className="hidden rounded-lg p-1.5 text-slate-400/70 transition-colors hover:bg-white/10 hover:text-white lg:inline-flex cursor-pointer"
                >
                  <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
                </button>
              </>
            )}
          </div>

          {sidebarCollapsed && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              aria-label="Perluas sidebar"
              title="Perluas sidebar"
              className="mt-3 hidden w-full items-center justify-center rounded-lg py-1.5 text-slate-400/80 transition-colors hover:bg-white/10 hover:text-white lg:flex cursor-pointer"
            >
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            </button>
          )}

          {/* Sector Switcher Popover Menu (only for multi-sector users) */}
          {canSwitchSectors && sectorMenuOpen && !sidebarCollapsed && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setSectorMenuOpen(false)}
                aria-hidden="true"
              />
              <div
                role="menu"
                aria-label="Pilih Sektor Hilirisasi"
                className="absolute top-full left-3.5 right-3.5 z-50 mt-1 rounded-xl border border-white/15 bg-[#0D253B] p-1.5 shadow-[0_18px_40px_-10px_rgba(2,8,20,0.65)]"
              >
                <div className="px-2.5 py-1 text-[9.5px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                  Pindah Sektor
                </div>
                <div className="mt-0.5 space-y-0.5">
                  {portalConfig.sectors
                    .filter((sector) => currentUser.allowedSectors.includes(sector.id))
                    .map((sector) => {
                      const SectorIcon = getSectorIcon(sector.id, sector.iconKey);
                    const isCurrent = sector.id === activeSector;
                    const isActive = sector.status === 'active';
                    return (
                      <button
                        key={sector.id}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          if (isActive) {
                            handleSelectSector(sector.id);
                          } else {
                            setSectorMenuOpen(false);
                            setActiveSector(null);
                          }
                        }}
                        className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[11.5px] transition-colors cursor-pointer ${
                          isCurrent
                            ? 'bg-[#00A870]/20 text-[#34D399] font-semibold'
                            : isActive
                            ? 'text-slate-100 hover:bg-white/[0.08]'
                            : 'text-slate-400 hover:bg-white/[0.05] hover:text-slate-200'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <SectorIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span className="truncate">{sector.shortName}</span>
                        </span>
                        {isCurrent ? (
                          <Check className="h-3.5 w-3.5 shrink-0 text-[#34D399]" aria-hidden="true" />
                        ) : !isActive ? (
                          <span className="shrink-0 text-[9.5px] text-slate-500">Segera</span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-1.5 border-t border-white/10 pt-1.5">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setSectorMenuOpen(false);
                      setActiveSector(null);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[11.5px] font-medium text-slate-200 transition-colors hover:bg-white/[0.08] hover:text-white cursor-pointer"
                  >
                    <LayoutGrid className="h-3.5 w-3.5 shrink-0 text-[#34D399]" aria-hidden="true" />
                    <span>Portal Semua Sektor</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="mx-4 border-t border-white/[0.1]" />

        {/* Navigation Links */}
        <nav
          aria-label="Menu Utama Dashboard"
          className={`sidebar-scroll flex-1 overflow-y-auto ${
            sidebarCollapsed ? 'px-3 py-3.5 space-y-2.5' : 'px-3.5 py-3.5 space-y-3'
          }`}
        >
          {/* Standalone Primary Item: Dashboard Overview */}
          {(() => {
            const PrimaryIcon = PRIMARY_NAV_ITEM.icon;
            const isActive = activeMenu === PRIMARY_NAV_ITEM.id;
            return (
              <button
                type="button"
                onClick={() => {
                  setActiveMenu(PRIMARY_NAV_ITEM.id);
                  setMobileMenuOpen(false);
                }}
                title={sidebarCollapsed ? PRIMARY_NAV_ITEM.label : PRIMARY_NAV_ITEM.subtitle}
                aria-current={isActive ? 'page' : undefined}
                className={`flex w-full items-center rounded-xl transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70 cursor-pointer ${
                  sidebarCollapsed
                    ? 'h-10 justify-center px-0'
                    : 'gap-3 px-3 py-2 text-left'
                } ${
                  isActive
                    ? 'bg-[#00A870] text-white font-semibold shadow-[0_6px_18px_-8px_rgba(0,168,112,0.7)]'
                    : 'text-slate-100/90 hover:bg-white/[0.06] hover:text-white font-medium'
                }`}
              >
                <PrimaryIcon
                  className={`h-4 w-4 shrink-0 stroke-[1.85] ${
                    isActive ? 'text-white' : 'text-slate-200/90'
                  }`}
                  aria-hidden="true"
                />
                {!sidebarCollapsed && (
                  <span className="truncate text-[12.5px] whitespace-nowrap">
                    {PRIMARY_NAV_ITEM.label}
                  </span>
                )}
              </button>
            );
          })()}

          {/* Collapsible Menu Groups (RBAC filtered) */}
          {visibleMenuGroups.map((group, groupIndex) => {
            const isExpanded = expandedGroups[group.groupId] ?? true;
            return (
              <div
                key={group.groupId}
                className={groupIndex > 0 ? 'border-t border-white/[0.08] pt-3' : 'pt-0.5'}
              >
                {!sidebarCollapsed && (
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.groupId)}
                    aria-expanded={isExpanded}
                    className="mb-1.5 flex w-full items-center justify-between px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-300/75 transition-colors hover:text-white cursor-pointer"
                  >
                    <span>{group.groupLabel}</span>
                    <ChevronDown
                      className={`h-3 w-3 shrink-0 transition-transform duration-150 ${
                        isExpanded ? 'rotate-0' : '-rotate-90'
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                )}

                {(isExpanded || sidebarCollapsed) && (
                  <div className="space-y-0.5">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const active = activeMenu === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setActiveMenu(item.id);
                            setMobileMenuOpen(false);
                          }}
                          title={sidebarCollapsed ? item.label : item.subtitle}
                          aria-current={active ? 'page' : undefined}
                          className={`flex w-full items-center rounded-xl transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70 cursor-pointer ${
                            sidebarCollapsed
                              ? 'h-10 justify-center px-0'
                              : 'gap-3 px-3 py-2 text-left'
                          } ${
                            active
                              ? 'bg-[#00A870] text-white font-semibold shadow-[0_6px_18px_-8px_rgba(0,168,112,0.7)]'
                              : 'text-slate-100/90 hover:bg-white/[0.06] hover:text-white font-medium'
                          }`}
                        >
                          <Icon
                            className={`h-4 w-4 shrink-0 stroke-[1.75] ${
                              active ? 'text-white' : 'text-slate-200/90'
                            }`}
                            aria-hidden="true"
                          />
                          {!sidebarCollapsed && (
                            <span className="truncate text-[12.5px] whitespace-nowrap">
                              {item.label}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Bottom Landmark Illustration & Copyright */}
        {!sidebarCollapsed ? (
          <div className="relative shrink-0 overflow-hidden pt-1">
            <BantenLandmarkArt className="block w-full select-none pointer-events-none" />
            <div className="pb-3 pt-1 text-center text-[10px] font-medium tracking-wide text-slate-300/75">
              © 2026 Pemprov Banten
            </div>
          </div>
        ) : (
          <div className="shrink-0 pb-3.5 pt-2 text-center font-mono-num text-[9.5px] text-slate-400/80">
            © 26
          </div>
        )}
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Frosted Modern Executive Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200/75 bg-white/85 px-4 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#081322]/85 sm:px-6 print:static">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden cursor-pointer"
              aria-label="Buka menu navigasi"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="min-w-0">
              <h1 className="font-display truncate text-sm font-bold tracking-tight text-[#0F2942] dark:text-white sm:text-base">
                Pemerintah Provinsi Banten — Dashboard Hilirisasi Pangan
              </h1>
              <div className="flex items-center gap-2 truncate text-xs text-slate-500 dark:text-slate-400">
                <span className="truncate font-semibold text-emerald-700 dark:text-emerald-400">
                  {activeMenuMeta.label}
                </span>
                <span aria-hidden="true">·</span>
                <span className="hidden md:inline truncate">{activeMenuMeta.subtitle}</span>
                <span className="hidden md:inline" aria-hidden="true">·</span>
                <span className="font-medium text-amber-700 dark:text-amber-400">
                  Data Simulasi
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 print:hidden">
            {canSwitchSectors && (
              <button
                type="button"
                onClick={() => setActiveSector(null)}
                title="Kembali ke Portal Pilih Sektor"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors hover:border-emerald-300 hover:bg-emerald-50/60 hover:text-emerald-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-emerald-800 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-300 cursor-pointer whitespace-nowrap shrink-0"
              >
                <LayoutGrid className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span className="hidden md:inline">Portal Sektor</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              className="inline-flex h-9 items-center gap-2 rounded-xl border border-slate-200/90 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0"
              aria-label={isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
            >
              {isDark ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                  <span className="hidden sm:inline">Mode Terang</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-[#0F2942]" aria-hidden="true" />
                  <span className="hidden sm:inline">Mode Gelap</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              className="hidden sm:inline-flex h-9 items-center gap-2 rounded-xl bg-[#0F2942] px-3.5 text-xs font-medium text-white transition-colors hover:bg-[#163A5C] dark:bg-emerald-600 dark:hover:bg-emerald-500 cursor-pointer whitespace-nowrap shrink-0"
              title="Mode Presentasi Layar Penuh"
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Keluar Presentasi</span>
                </>
              ) : (
                <>
                  <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Mode Presentasi</span>
                </>
              )}
            </button>

            <div className="hidden h-6 w-px bg-slate-200 dark:bg-slate-700 md:block" aria-hidden="true" />

            <div className="hidden items-center gap-2.5 md:flex">
              <div
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0B2135] text-[11px] font-bold text-[#34D399] dark:bg-emerald-950/70 dark:text-emerald-300"
                title={`${currentUser.name} (${currentUser.roleLabel})`}
              >
                {getUserInitials(currentUser.name)}
              </div>
              <div className="hidden xl:block leading-tight min-w-0 max-w-[140px]">
                <div className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                  {currentUser.name}
                </div>
                <div className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                  {ROLE_META[currentUser.role]?.shortLabel ?? currentUser.roleLabel}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              title="Keluar dari Dashboard"
              aria-label="Keluar dari Dashboard"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-2.5 text-xs font-medium text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-rose-900/70 dark:hover:bg-rose-950/40 dark:hover:text-rose-300 cursor-pointer whitespace-nowrap shrink-0"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </header>

        {/* Main Workspace Container */}
        <main className="mx-auto w-full max-w-[1480px] flex-1 space-y-6 p-4 sm:p-6">
          {syncError && (
            <div
              role="alert"
              className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-200"
            >
              <span>{syncError}</span>
              <button
                type="button"
                onClick={() => setSyncError(null)}
                className="shrink-0 text-rose-600 hover:text-rose-900 dark:text-rose-300 cursor-pointer"
                aria-label="Tutup pesan"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          <GlobalFilterBar
            filters={filters}
            onChange={setFilters}
            onReset={() => setFilters(DEFAULT_FILTERS)}
            commodities={dataset.commodities}
            regions={dataset.regions}
          />

          {activeMenu === 'overview' && (
            <OverviewView
              filters={filters}
              summary={summary}
              monthlyTrend={monthlyTrend}
              commodityStats={commodityStats}
              categoryStats={categoryStats}
              regionStats={regionStats}
              tableRows={tableRows}
              inspectedRegion={inspectedRegion}
              onSelectMapRegion={handleSelectMapRegion}
              onToggleRegionFilter={handleToggleRegionFilter}
              onNavigateToMap={() => setActiveMenu('peta')}
              isDark={isDark}
              commodities={dataset.commodities}
              regions={dataset.regions}
              marketPrices={marketPrices}
              isServerMode={apiMode === 'postgres'}
              canSyncMarketPrices={
                canEditCms ||
                hasPermission(currentUser.role, 'portal:manage_rbac', portalConfig.rolePermissions)
              }
              isSyncingMarketPrices={isSyncingMarketPrices}
              onSyncMarketPrices={handleSyncMarketPrices}
              marketSyncFeedback={marketSyncFeedback}
            />
          )}

          {activeMenu === 'komoditas' && (
            <KomoditasView
              commodityStats={commodityStats}
              activeCommodityId={filters.commodityId}
              commodities={dataset.commodities}
              onFilterByCommodity={(id) =>
                setFilters((prev) => ({
                  ...prev,
                  commodityId: id,
                  processedProduct: 'all',
                }))
              }
            />
          )}

          {activeMenu === 'produksi' && (
            <ProduksiView
              filters={filters}
              summary={summary}
              monthlyTrend={monthlyTrend}
              commodityStats={commodityStats}
              categoryStats={categoryStats}
              regionStats={regionStats}
              isDark={isDark}
            />
          )}

          {activeMenu === 'hilirisasi' && (
            <HilirisasiView
              filters={filters}
              summary={summary}
              commodityStats={commodityStats}
              tableRows={tableRows}
              isDark={isDark}
              commodities={dataset.commodities}
              marketPrices={marketPrices}
            />
          )}

          {activeMenu === 'industri' && (
            <IndustriView
              industries={filteredIndustries}
              regionStats={regionStats}
              totalUnitsAll={summary.totalProcessingUnits}
            />
          )}

          {activeMenu === 'peta' && (
            <PetaView
              filters={filters}
              regionStats={regionStats}
              inspectedRegion={inspectedRegion}
              onSelectMapRegion={handleSelectMapRegion}
              onToggleRegionFilter={handleToggleRegionFilter}
              isDark={isDark}
              regions={dataset.regions}
            />
          )}

          {activeMenu === 'laporan' && (
            <LaporanView
              filters={filters}
              summary={summary}
              regionStats={regionStats}
              commodityStats={commodityStats}
              tableRows={tableRows}
            />
          )}

          {effectiveActiveMenu === 'cms' && canViewCms && (
            <CmsView
              dataset={dataset}
              filters={filters}
              onUpdateDataset={handleUpdateDataset}
              permissions={{
                canCreate: canCreateCms,
                canEdit: canEditCms,
                canDelete: canDeleteCms,
                canExport: canExportReport,
              }}
            />
          )}
        </main>

        {/* Quiet Official Footer */}
        <footer className="border-t border-slate-200/75 bg-white/80 px-6 py-4 text-xs text-slate-500 backdrop-blur-sm dark:border-slate-800/80 dark:bg-[#081322]/80 dark:text-slate-400 print:hidden">
          <div className="mx-auto flex max-w-[1480px] flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              Pemerintah Provinsi Banten · Prototype Sistem Pemantauan Hilirisasi Sektor Pangan (Data Simulasi)
            </div>
            <div>
              8 Kabupaten/Kota · {dataset.commodities.length} Komoditas Prioritas ·{' '}
              {apiMode === 'postgres' ? 'Database PostgreSQL Aktif' : 'CMS Lokal Aktif'}
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
