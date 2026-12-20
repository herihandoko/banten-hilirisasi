import { useState } from 'react';
import {
  ArrowRight,
  Building2,
  Clock,
  Factory,
  Fish,
  Flame,
  Landmark,
  Layers,
  LogOut,
  MapPin,
  Moon,
  PawPrint,
  Settings2,
  Ship,
  Sprout,
  Sun,
  Trees,
} from 'lucide-react';
import {
  BANTEN_SECTORS,
  type SectorIconKey,
  type SectorId,
  type SectorMeta,
} from '@/data/sectors';
import { getUserInitials, type AuthUser } from '@/services/authStore';
import type { DashboardSummary } from '@/types/hilirisasi';
import { formatCurrencyMiliar, formatNumber, formatPercent } from '@/lib/utils';
import { PemprovLogo } from '@/components/PemprovLogo';
import { BantenLandmarkArt } from '@/components/BantenLandmarkArt';
import { ModalDialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

interface SectorPortalViewProps {
  user: AuthUser;
  sectors?: SectorMeta[];
  panganSummary: DashboardSummary;
  onSelectSector: (sectorId: SectorId) => void;
  onOpenPortalCms?: () => void;
  onLogout: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
}

export function getSectorIcon(sectorId: SectorId, iconKey?: SectorIconKey) {
  const key = iconKey ?? sectorId;
  switch (key) {
    case 'pangan':
    case 'sprout':
      return Sprout;
    case 'perikanan':
    case 'fish':
      return Fish;
    case 'perkebunan':
    case 'trees':
      return Trees;
    case 'peternakan':
    case 'paw':
      return PawPrint;
    case 'manufaktur':
    case 'factory':
      return Factory;
    case 'energi':
    case 'flame':
      return Flame;
    case 'ship':
      return Ship;
    case 'landmark':
      return Landmark;
    default:
      return Layers;
  }
}

export function SectorPortalView({
  user,
  sectors = BANTEN_SECTORS,
  panganSummary,
  onSelectSector,
  onOpenPortalCms,
  onLogout,
  isDark,
  onToggleTheme,
}: SectorPortalViewProps) {
  const [previewSector, setPreviewSector] = useState<SectorMeta | null>(null);
  const visibleSectors = sectors.filter((s) =>
    user.allowedSectors.includes(s.id)
  );
  const activeCount = visibleSectors.filter((s) => s.status === 'active').length;
  const isBalancedTwoCol =
    visibleSectors.length === 2 || visibleSectors.length === 4;
  const gridColsClass = isBalancedTwoCol
    ? 'grid-cols-1 gap-6 md:grid-cols-2'
    : 'grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3';

  const handleCardAction = (sector: SectorMeta) => {
    if (sector.status === 'active') {
      onSelectSector(sector.id);
    } else {
      setPreviewSector(sector);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7FB] bg-grid-subtle text-slate-900 dark:bg-[#060E1A] dark:text-slate-100 flex flex-col">
      {/* Clean Executive Top Bar */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200/75 bg-white/85 px-4 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#081322]/85 sm:px-8">
        <div className="flex items-center gap-3 min-w-0">
          <PemprovLogo className="h-9 w-9 shrink-0" />
          <div className="min-w-0">
            <div className="font-display truncate text-sm font-bold leading-tight text-[#0F2942] dark:text-white sm:text-base">
              Hilirisasi Provinsi Banten
            </div>
            <div className="truncate text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
              Portal Multi-Sektor · Data Simulasi
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onOpenPortalCms && (
            <button
              type="button"
              onClick={onOpenPortalCms}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:border-emerald-300 hover:bg-emerald-50/60 hover:text-emerald-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-emerald-800 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-300 cursor-pointer whitespace-nowrap"
            >
              <Settings2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span className="hidden sm:inline">Kelola Portal</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex h-9 items-center gap-2 rounded-xl border border-slate-200/90 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
            aria-label={isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
          >
            {isDark ? (
              <Sun className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
            ) : (
              <Moon className="h-3.5 w-3.5 text-[#0F2942]" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{isDark ? 'Mode Terang' : 'Mode Gelap'}</span>
          </button>

          <div className="hidden h-6 w-px bg-slate-200 dark:bg-slate-700 md:block" aria-hidden="true" />

          <div className="hidden items-center gap-2.5 md:flex">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0B2135] text-[11px] font-bold text-[#34D399] dark:bg-emerald-950/70 dark:text-emerald-300">
              {getUserInitials(user.name)}
            </div>
            <div className="hidden lg:block leading-tight min-w-0 max-w-[170px]">
              <div className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                {user.name}
              </div>
              <div className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                {user.roleLabel}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-2.5 text-xs font-medium text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-rose-900/70 dark:hover:bg-rose-950/40 dark:hover:text-rose-300 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Keluar</span>
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1280px] flex-1 space-y-7 px-4 py-8 sm:px-8">
        {/* Midnight Navy Hero Banner with Flowing Contours & Preserved BantenLandmarkArt */}
        <section className="sidebar-surface relative overflow-hidden rounded-2xl border border-slate-800/40 text-white shadow-[0_1px_2px_rgba(15,23,42,0.06),0_12px_32px_-16px_rgba(9,28,46,0.35)]">
          <svg
            viewBox="0 0 1200 320"
            fill="none"
            preserveAspectRatio="xMidYMid slice"
            className="pointer-events-none absolute inset-0 h-full w-full select-none"
            aria-hidden="true"
          >
            <path
              d="M-60 95C210 15 470 165 760 75C970 10 1100 75 1260 30"
              stroke="#9CC2B8"
              strokeOpacity="0.09"
              strokeWidth="1"
            />
            <path
              d="M-60 155C230 70 495 215 790 125C995 65 1115 125 1260 85"
              stroke="#CBD5E1"
              strokeOpacity="0.06"
              strokeWidth="0.9"
            />
            <path
              d="M-60 215C250 130 520 265 820 180C1020 125 1130 180 1260 145"
              stroke="#CBD5E1"
              strokeOpacity="0.042"
              strokeWidth="0.85"
            />
          </svg>
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#071522]/65 to-transparent"
            aria-hidden="true"
          />

          <div className="grid grid-cols-1 items-end lg:grid-cols-12">
            <div className="relative z-10 p-6 sm:p-8 lg:col-span-8 lg:p-10">
              <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#34D399]">
                Selamat Datang, {user.name}
              </div>
              <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl [text-wrap:balance]">
                Pilih Sektor Hilirisasi Daerah
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300/85">
                Akses modul pemantauan terpadu Pemerintah Provinsi Banten per sektor unggulan. Saat ini{' '}
                <strong className="text-white">Sektor Pangan</strong> telah aktif sebagai tahap awal (PoC) dengan data simulasi lengkap di delapan kabupaten/kota.
              </p>

              <div className="mt-7 grid grid-cols-2 gap-5 border-t border-white/[0.12] pt-5 sm:grid-cols-4">
                <div>
                  <div className="text-[11px] text-slate-300/75">Sektor Anda</div>
                  <div className="mt-0.5 font-mono-num text-xl font-bold text-white">
                    {visibleSectors.length}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-300/75">Sektor Aktif</div>
                  <div className="mt-0.5 font-mono-num text-xl font-bold text-[#34D399]">
                    {activeCount}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-300/75">Wilayah Pantau</div>
                  <div className="mt-0.5 font-mono-num text-xl font-bold text-white">8</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-300/75">Nilai Ekonomi Pangan</div>
                  <div className="mt-0.5 font-mono-num text-lg font-bold text-[#34D399] sm:text-xl">
                    {formatCurrencyMiliar(panganSummary.estimatedEconomicValueMiliar)}
                  </div>
                </div>
              </div>
            </div>

            <div className="relative z-10 hidden lg:col-span-4 lg:flex lg:items-end lg:justify-end">
              <BantenLandmarkArt className="block w-full max-w-[340px] select-none pointer-events-none opacity-95" />
            </div>
          </div>
        </section>

        {/* Sector Selection Grid */}
        <section aria-labelledby="sector-grid-heading">
          <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2
                id="sector-grid-heading"
                className="font-display text-lg font-bold text-[#0F2942] dark:text-white"
              >
                Daftar Sektor Strategis
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Setiap sektor menggunakan kerangka dashboard, peta wilayah, dan CMS yang seragam.
              </p>
            </div>
          </div>

          <div className={`grid ${gridColsClass}`}>
            {visibleSectors.map((sector) => {
              const Icon = getSectorIcon(sector.id, sector.iconKey);
              const isActive = sector.status === 'active';

              return (
                <button
                  key={sector.id}
                  type="button"
                  onClick={() => handleCardAction(sector)}
                  className={`group flex h-full flex-col justify-between rounded-xl border text-left transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B6E52]/50 ${
                    isBalancedTwoCol ? 'p-7' : 'p-6'
                  } ${
                    isActive
                      ? 'border-[#0B6E52]/40 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:-translate-y-0.5 hover:border-[#0B6E52] hover:shadow-[0_10px_24px_-14px_rgba(15,23,42,0.18)] dark:border-emerald-700/60 dark:bg-[#0D1827] dark:hover:border-emerald-500'
                      : 'border-slate-200/90 bg-white hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_8px_20px_-14px_rgba(15,23,42,0.14)] dark:border-slate-800 dark:bg-[#0D1827]/85 dark:hover:border-slate-700 dark:hover:bg-[#0D1827]'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${sector.accentBg}`}
                      >
                        <Icon className={`h-5 w-5 ${sector.accentText}`} aria-hidden="true" />
                      </div>
                      <span
                        className={`text-[11px] font-semibold whitespace-nowrap ${
                          isActive
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        {sector.phaseLabel}
                      </span>
                    </div>

                    <h3 className="mt-4 font-display text-lg font-bold tracking-tight text-[#0F2942] dark:text-white">
                      {sector.name}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {sector.description}
                    </p>

                    {isBalancedTwoCol && (
                      <p className="mt-3 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                          Komoditas utama:
                        </span>{' '}
                        {sector.plannedCommodities.join(', ')}
                      </p>
                    )}

                    {isActive ? (
                      <div className="mt-5 grid grid-cols-3 gap-2 border-y border-slate-100 py-3 dark:border-slate-800/80">
                        <div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400">Komoditas</div>
                          <div className="font-mono-num text-sm font-bold text-slate-900 dark:text-white">
                            {panganSummary.totalCommodities}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400">Hilirisasi</div>
                          <div className="font-mono-num text-sm font-bold text-emerald-700 dark:text-emerald-400">
                            {formatPercent(panganSummary.hilirisasiRatePct)}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400">Industri</div>
                          <div className="font-mono-num text-sm font-bold text-slate-900 dark:text-white">
                            {formatNumber(panganSummary.totalProcessingUnits)}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-5 space-y-1.5 border-y border-slate-100 py-3 text-[11px] text-slate-500 dark:border-slate-800/80 dark:text-slate-400">
                        <div className="flex items-center gap-1.5 truncate">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                          <span className="truncate">{sector.priorityRegions.join(' · ')}</span>
                        </div>
                        <div className="flex items-center gap-1.5 truncate">
                          <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                          <span className="truncate">{sector.leadAgency}</span>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between">
                    <span
                      className={`text-xs font-semibold ${
                        isActive
                          ? 'text-[#00A870] dark:text-emerald-400'
                          : 'text-slate-500 group-hover:text-slate-800 dark:text-slate-400 dark:group-hover:text-slate-200'
                      }`}
                    >
                      {isActive ? 'Buka Dashboard' : 'Lihat Rencana Modul'}
                    </span>
                    <ArrowRight
                      className={`h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5 ${
                        isActive
                          ? 'text-[#00A870] dark:text-emerald-400'
                          : 'text-slate-400 dark:text-slate-500'
                      }`}
                      aria-hidden="true"
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200/75 bg-white/80 px-6 py-4 text-xs text-slate-500 dark:border-slate-800/80 dark:bg-[#081322]/80 dark:text-slate-400">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <span>Pemerintah Provinsi Banten · Portal Hilirisasi Multi-Sektor (Data Simulasi)</span>
          <span>Arsitektur Modular · 8 Kabupaten/Kota</span>
        </div>
      </footer>

      {/* Upcoming Sector Roadmap Dialog */}
      <ModalDialog
        open={Boolean(previewSector)}
        onClose={() => setPreviewSector(null)}
        title={previewSector?.name ?? ''}
        description={previewSector?.description}
        maxWidthClass="max-w-[480px]"
      >
        {previewSector && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-700 dark:text-amber-400">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{previewSector.phaseLabel}</span>
            </div>

            <div>
              <div className="font-semibold text-slate-700 dark:text-slate-200">
                OPD Pengampu Rencana
              </div>
              <div className="mt-1 text-slate-600 dark:text-slate-400">
                {previewSector.leadAgency}
              </div>
            </div>

            <div>
              <div className="font-semibold text-slate-700 dark:text-slate-200">
                Wilayah Prioritas
              </div>
              <div className="mt-1 text-slate-600 dark:text-slate-400">
                {previewSector.priorityRegions.join(' · ')}
              </div>
            </div>

            <div>
              <div className="font-semibold text-slate-700 dark:text-slate-200">
                Komoditas & Target Produk Hilir
              </div>
              <p className="mt-1 leading-relaxed text-slate-600 dark:text-slate-400">
                <span className="font-medium text-slate-800 dark:text-slate-200">Hulu:</span>{' '}
                {previewSector.plannedCommodities.join(', ')}.{' '}
                <span className="font-medium text-slate-800 dark:text-slate-200">Hilir:</span>{' '}
                {previewSector.targetOutputs.join(', ')}.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-slate-200/80 pt-4 dark:border-slate-800">
              <Button variant="outline" size="sm" onClick={() => setPreviewSector(null)}>
                Tutup
              </Button>
              <Button
                variant="emerald"
                size="sm"
                onClick={() => {
                  setPreviewSector(null);
                  onSelectSector('pangan');
                }}
              >
                Buka Sektor Pangan
              </Button>
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  );
}
