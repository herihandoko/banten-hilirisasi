import { Fragment, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Check,
  Edit3,
  History,
  Layers,
  LogOut,
  Lock,
  Moon,
  Plus,
  RotateCcw,
  Shield,
  ShieldCheck,
  Sun,
  Trash2,
  Users,
} from 'lucide-react';
import type { SectorIconKey, SectorMeta, SectorStatus } from '@/data/sectors';
import { getUserInitials, type AuthUser, type DemoAccount, type UserRole } from '@/services/authStore';
import {
  ALL_ROLES,
  cloneRolePermissions,
  DEFAULT_ROLE_PERMISSIONS,
  hasPermission,
  PERMISSION_LIST,
  ROLE_META,
  type PermissionKey,
} from '@/services/rbac';
import {
  appendPortalAudit,
  createInitialPortalConfig,
  type PortalConfig,
} from '@/services/portalStore';
import { getSectorIcon } from '@/components/views/SectorPortalView';
import { PemprovLogo } from '@/components/PemprovLogo';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { FormActions, FormField, FormSection } from '@/components/ui/form-field';
import { ModalDialog } from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface PortalCmsViewProps {
  user: AuthUser;
  portalConfig: PortalConfig;
  isServerMode?: boolean;
  errorMessage?: string | null;
  onUpdateConfig: (next: PortalConfig) => Promise<void> | void;
  onResetPortal?: () => Promise<void> | void;
  onBackToPortal: () => void;
  onLogout: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
}

type PortalCmsTab = 'sectors' | 'users' | 'rbac' | 'audit';

const ACCENT_PRESETS = [
  { label: 'Emerald', swatch: 'bg-emerald-500', bg: 'bg-emerald-500/12 dark:bg-emerald-500/15', text: 'text-emerald-700 dark:text-emerald-400' },
  { label: 'Sky Blue', swatch: 'bg-sky-500', bg: 'bg-sky-500/12 dark:bg-sky-500/15', text: 'text-sky-700 dark:text-sky-400' },
  { label: 'Amber', swatch: 'bg-amber-500', bg: 'bg-amber-500/12 dark:bg-amber-500/15', text: 'text-amber-700 dark:text-amber-400' },
  { label: 'Indigo', swatch: 'bg-indigo-500', bg: 'bg-indigo-500/12 dark:bg-indigo-500/15', text: 'text-indigo-700 dark:text-indigo-400' },
  { label: 'Rose', swatch: 'bg-rose-500', bg: 'bg-rose-500/12 dark:bg-rose-500/15', text: 'text-rose-700 dark:text-rose-400' },
  { label: 'Teal', swatch: 'bg-teal-500', bg: 'bg-teal-500/12 dark:bg-teal-500/15', text: 'text-teal-700 dark:text-teal-400' },
];

const ICON_OPTIONS: Array<{ key: SectorIconKey; label: string }> = [
  { key: 'sprout', label: 'Tanaman / Pangan' },
  { key: 'fish', label: 'Perikanan / Laut' },
  { key: 'trees', label: 'Perkebunan / Hutan' },
  { key: 'paw', label: 'Peternakan' },
  { key: 'factory', label: 'Industri / Pabrik' },
  { key: 'flame', label: 'Energi / Tambang' },
  { key: 'ship', label: 'Pelabuhan / Logistik' },
  { key: 'landmark', label: 'Pariwisata / Ekonomi Kreatif' },
  { key: 'layers', label: 'Umum / Lainnya' },
];

function slugifySectorId(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 28) || `sektor_${Date.now()}`;
}

function splitCommaList(val: string): string[] {
  return val
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function buildAccessSummary(allowedIds: string[], allSectors: SectorMeta[]): string {
  if (allowedIds.length === 0) return 'Belum ada sektor';
  if (allowedIds.length === 1) {
    const s = allSectors.find((x) => x.id === allowedIds[0]);
    return `Langsung masuk · Khusus ${s?.name ?? allowedIds[0]}`;
  }
  if (allowedIds.length === allSectors.length) {
    return `Akses lintas sektor (Portal ${allowedIds.length} Sektor)`;
  }
  const names = allowedIds
    .map((id) => allSectors.find((x) => x.id === id)?.shortName ?? id)
    .slice(0, 3)
    .join(', ');
  return `${allowedIds.length} Sektor · ${names}${allowedIds.length > 3 ? '…' : ''}`;
}

function getRoutingPreviewLabel(count: number): string {
  if (count <= 1) return 'Langsung Dashboard';
  if (count === 2 || count === 4) return 'Portal 2 Kolom';
  return 'Portal 3 Kolom';
}

export function PortalCmsView({
  user,
  portalConfig,
  isServerMode = false,
  errorMessage = null,
  onUpdateConfig,
  onResetPortal,
  onBackToPortal,
  onLogout,
  isDark,
  onToggleTheme,
}: PortalCmsViewProps) {
  const canManageSectors = hasPermission(user.role, 'portal:manage_sectors', portalConfig.rolePermissions);
  const canManageUsers = hasPermission(user.role, 'portal:manage_users', portalConfig.rolePermissions);
  const canManageRbac = hasPermission(user.role, 'portal:manage_rbac', portalConfig.rolePermissions);
  const canViewAudit = hasPermission(user.role, 'audit:view', portalConfig.rolePermissions);

  const initialTab: PortalCmsTab = canManageSectors
    ? 'sectors'
    : canManageUsers
    ? 'users'
    : canManageRbac
    ? 'rbac'
    : 'audit';

  const [activeTab, setActiveTab] = useState<PortalCmsTab>(initialTab);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  // Sector modal state
  const [sectorModalOpen, setSectorModalOpen] = useState(false);
  const [editingSectorId, setEditingSectorId] = useState<string | null>(null);
  const [sectorError, setSectorError] = useState<string | null>(null);
  const [sectorForm, setSectorForm] = useState({
    name: '',
    shortName: '',
    status: 'upcoming' as SectorStatus,
    phaseLabel: 'Tahap 2 · Segera',
    description: '',
    leadAgency: '',
    priorityRegions: '',
    plannedCommodities: '',
    targetOutputs: '',
    accentIndex: 1,
    iconKey: 'layers' as SectorIconKey,
  });

  // User modal state
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingEmail, setEditingEmail] = useState<string | null>(null);
  const [userError, setUserError] = useState<string | null>(null);
  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'kepala_opd' as UserRole,
    roleLabel: 'Kepala OPD',
    unit: '',
    allowedSectors: ['pangan'] as string[],
  });

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 3600);
  };

  // --- Sector CRUD ---
  const openCreateSector = () => {
    setEditingSectorId(null);
    setSectorError(null);
    setSectorForm({
      name: '',
      shortName: '',
      status: 'upcoming',
      phaseLabel: 'Tahap 4 · Rencana',
      description: '',
      leadAgency: '',
      priorityRegions: 'Kab. Serang, Kab. Tangerang',
      plannedCommodities: '',
      targetOutputs: '',
      accentIndex: 1,
      iconKey: 'layers',
    });
    setSectorModalOpen(true);
  };

  const openEditSector = (sector: SectorMeta) => {
    setEditingSectorId(sector.id);
    setSectorError(null);
    const accentIdx = Math.max(
      0,
      ACCENT_PRESETS.findIndex((a) => a.bg === sector.accentBg)
    );
    setSectorForm({
      name: sector.name,
      shortName: sector.shortName,
      status: sector.status,
      phaseLabel: sector.phaseLabel,
      description: sector.description,
      leadAgency: sector.leadAgency,
      priorityRegions: sector.priorityRegions.join(', '),
      plannedCommodities: sector.plannedCommodities.join(', '),
      targetOutputs: sector.targetOutputs.join(', '),
      accentIndex: accentIdx,
      iconKey: sector.iconKey ?? 'layers',
    });
    setSectorModalOpen(true);
  };

  const handleSaveSector = (e: FormEvent) => {
    e.preventDefault();
    const name = sectorForm.name.trim();
    const shortName = sectorForm.shortName.trim() || name;
    if (!name) {
      setSectorError('Nama sektor wajib diisi.');
      return;
    }

    const accent = ACCENT_PRESETS[sectorForm.accentIndex] ?? ACCENT_PRESETS[0];
    const id = editingSectorId ?? slugifySectorId(name);

    if (!editingSectorId && portalConfig.sectors.some((s) => s.id === id)) {
      setSectorError('Nama sektor menghasilkan kode yang sudah digunakan.');
      return;
    }

    const nextSector: SectorMeta = {
      id,
      name,
      shortName,
      status: sectorForm.status,
      phaseLabel:
        sectorForm.phaseLabel.trim() ||
        (sectorForm.status === 'active' ? 'Tahap 1 · Aktif' : 'Tahap Berikutnya'),
      description:
        sectorForm.description.trim() ||
        'Pengembangan rantai nilai tambah dan hilirisasi komoditas unggulan Provinsi Banten.',
      leadAgency: sectorForm.leadAgency.trim() || 'OPD Provinsi Banten',
      priorityRegions: splitCommaList(sectorForm.priorityRegions),
      plannedCommodities: splitCommaList(sectorForm.plannedCommodities),
      targetOutputs: splitCommaList(sectorForm.targetOutputs),
      accentBg: accent.bg,
      accentText: accent.text,
      iconKey: sectorForm.iconKey,
    };

    const nextSectors = editingSectorId
      ? portalConfig.sectors.map((s) => (s.id === editingSectorId ? nextSector : s))
      : [...portalConfig.sectors, nextSector];

    // Refresh accessSummary on accounts in case sector shortName changed
    const nextAccounts = portalConfig.accounts.map((acc) => ({
      ...acc,
      accessSummary: buildAccessSummary(acc.allowedSectors, nextSectors),
    }));

    const nextConfig: PortalConfig = {
      ...portalConfig,
      sectors: nextSectors,
      accounts: nextAccounts,
      auditLogs: appendPortalAudit(
        portalConfig,
        user.name,
        'Sektor',
        editingSectorId
          ? `Memperbarui data sektor "${nextSector.name}" (${nextSector.phaseLabel}).`
          : `Menambahkan sektor baru "${nextSector.name}".`
      ),
    };

    onUpdateConfig(nextConfig);
    setSectorModalOpen(false);
    showNotice(
      editingSectorId
        ? `Sektor "${nextSector.name}" berhasil diperbarui.`
        : `Sektor "${nextSector.name}" berhasil ditambahkan.`
    );
  };

  const handleDeleteSector = (sector: SectorMeta) => {
    if (sector.id === 'pangan') return;
    const nextSectors = portalConfig.sectors.filter((s) => s.id !== sector.id);
    const nextAccounts = portalConfig.accounts.map((acc) => {
      const filtered = acc.allowedSectors.filter((id) => id !== sector.id);
      const ensured = filtered.length > 0 ? filtered : ['pangan'];
      return {
        ...acc,
        allowedSectors: ensured,
        accessSummary: buildAccessSummary(ensured, nextSectors),
      };
    });

    onUpdateConfig({
      ...portalConfig,
      sectors: nextSectors,
      accounts: nextAccounts,
      auditLogs: appendPortalAudit(
        portalConfig,
        user.name,
        'Sektor',
        `Menghapus sektor "${sector.name}".`
      ),
    });
    showNotice(`Sektor "${sector.name}" telah dihapus.`);
  };

  // --- User CRUD ---
  const openCreateUser = () => {
    setEditingEmail(null);
    setUserError(null);
    setUserForm({
      name: '',
      email: '',
      password: '',
      role: 'kepala_opd',
      roleLabel: 'Kepala OPD',
      unit: '',
      allowedSectors: ['pangan'],
    });
    setUserModalOpen(true);
  };

  const openEditUser = (acc: DemoAccount) => {
    setEditingEmail(acc.email);
    setUserError(null);
    setUserForm({
      name: acc.name,
      email: acc.email,
      password: isServerMode ? '' : acc.password,
      role: acc.role,
      roleLabel: acc.roleLabel,
      unit: acc.unit,
      allowedSectors: [...acc.allowedSectors],
    });
    setUserModalOpen(true);
  };

  const toggleUserSector = (sectorId: string) => {
    setUserForm((prev) => {
      const exists = prev.allowedSectors.includes(sectorId);
      const next = exists
        ? prev.allowedSectors.filter((id) => id !== sectorId)
        : [...prev.allowedSectors, sectorId];
      return { ...prev, allowedSectors: next };
    });
  };

  const handleSaveUser = (e: FormEvent) => {
    e.preventDefault();
    const name = userForm.name.trim();
    const email = userForm.email.trim().toLowerCase();
    const password = userForm.password.trim();

    if (!name || !email) {
      setUserError('Nama lengkap dan email wajib diisi.');
      return;
    }
    const passwordOptional = isServerMode && Boolean(editingEmail);
    if (!passwordOptional && password.length < (isServerMode ? 4 : 1)) {
      setUserError(
        isServerMode
          ? 'Kata sandi wajib diisi (minimal 4 karakter) untuk pengguna baru.'
          : 'Nama lengkap, email, dan kata sandi wajib diisi.'
      );
      return;
    }
    if (passwordOptional && password.length > 0 && password.length < 4) {
      setUserError('Jika diubah, kata sandi baru minimal 4 karakter.');
      return;
    }
    if (userForm.allowedSectors.length === 0) {
      setUserError('Pilih minimal 1 sektor yang dapat diakses akun ini.');
      return;
    }

    const emailDuplicate = portalConfig.accounts.some(
      (a) =>
        a.email.toLowerCase() === email &&
        a.email.toLowerCase() !== (editingEmail ?? '').toLowerCase()
    );
    if (emailDuplicate) {
      setUserError('Email tersebut sudah terdaftar pada akun lain.');
      return;
    }

    const nextAccount: DemoAccount = {
      name,
      email,
      password,
      role: userForm.role,
      roleLabel: userForm.roleLabel.trim() || ROLE_META[userForm.role].label,
      unit: userForm.unit.trim() || 'Pemerintah Provinsi Banten',
      allowedSectors: userForm.allowedSectors,
      accessSummary: buildAccessSummary(userForm.allowedSectors, portalConfig.sectors),
    };

    const nextAccounts = editingEmail
      ? portalConfig.accounts.map((a) =>
          a.email.toLowerCase() === editingEmail.toLowerCase() ? nextAccount : a
        )
      : [...portalConfig.accounts, nextAccount];

    onUpdateConfig({
      ...portalConfig,
      sectors: portalConfig.sectors,
      accounts: nextAccounts,
      auditLogs: appendPortalAudit(
        portalConfig,
        user.name,
        'Pengguna',
        editingEmail
          ? `Memperbarui akun "${nextAccount.name}" (${nextAccount.allowedSectors.length} sektor).`
          : `Menambahkan akun "${nextAccount.name}" (${nextAccount.allowedSectors.length} sektor).`
      ),
    });

    setUserModalOpen(false);
    showNotice(
      editingEmail
        ? `Akun "${nextAccount.name}" berhasil diperbarui.`
        : `Akun "${nextAccount.name}" berhasil ditambahkan.`
    );
  };

  const handleDeleteUser = (acc: DemoAccount) => {
    if (acc.email.toLowerCase() === user.email.toLowerCase()) return;
    const nextAccounts = portalConfig.accounts.filter(
      (a) => a.email.toLowerCase() !== acc.email.toLowerCase()
    );
    onUpdateConfig({
      ...portalConfig,
      sectors: portalConfig.sectors,
      accounts: nextAccounts,
      auditLogs: appendPortalAudit(
        portalConfig,
        user.name,
        'Pengguna',
        `Menghapus akun "${acc.name}" (${acc.email}).`
      ),
    });
    showNotice(`Akun "${acc.name}" telah dihapus.`);
  };

  const handleToggleRolePermission = (role: UserRole, permission: PermissionKey) => {
    if (!canManageRbac) return;
    if (role === 'super_admin' && permission === 'portal:manage_rbac') return;

    const currentList = portalConfig.rolePermissions[role] ?? [];
    const exists = currentList.includes(permission);
    const nextList = exists
      ? currentList.filter((p) => p !== permission)
      : [...currentList, permission];

    const permMeta = PERMISSION_LIST.find((p) => p.key === permission);
    const nextPermissions = {
      ...portalConfig.rolePermissions,
      [role]: nextList,
    };

    onUpdateConfig({
      ...portalConfig,
      rolePermissions: nextPermissions,
      auditLogs: appendPortalAudit(
        portalConfig,
        user.name,
        'RBAC',
        `${exists ? 'Mencabut' : 'Memberikan'} izin "${permMeta?.label ?? permission}" untuk peran ${ROLE_META[role].shortLabel}.`
      ),
    });
    showNotice(
      `Izin "${permMeta?.label ?? permission}" untuk ${ROLE_META[role].shortLabel} telah ${exists ? 'dicabut' : 'diaktifkan'}.`
    );
  };

  const handleResetRbacDefault = () => {
    if (!canManageRbac) return;
    onUpdateConfig({
      ...portalConfig,
      rolePermissions: cloneRolePermissions(DEFAULT_ROLE_PERMISSIONS),
      auditLogs: appendPortalAudit(
        portalConfig,
        user.name,
        'RBAC',
        'Mengembalikan matriks izin peran (RBAC) ke pengaturan bawaan.'
      ),
    });
    showNotice('Matriks RBAC dikembalikan ke pengaturan bawaan.');
  };

  const handleResetDefault = async () => {
    if (isServerMode && onResetPortal) {
      await onResetPortal();
      setConfirmResetOpen(false);
      showNotice('Pengaturan Portal di database telah dikembalikan ke data bawaan.');
      return;
    }
    const initial = createInitialPortalConfig();
    onUpdateConfig({
      ...initial,
      auditLogs: [
        {
          id: `reset-${Date.now()}`,
          timestamp: new Date().toISOString(),
          actor: user.name,
          category: 'Sistem',
          action: 'Mengembalikan daftar sektor, RBAC, dan akun demo ke pengaturan bawaan.',
        },
      ],
    });
    setConfirmResetOpen(false);
    showNotice('Pengaturan Portal telah dikembalikan ke data bawaan.');
  };

  return (
    <div className="min-h-screen bg-[#F4F7FB] bg-grid-subtle text-slate-900 dark:bg-[#060E1A] dark:text-slate-100 flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200/75 bg-white/85 px-4 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#081322]/85 sm:px-8">
        <div className="flex items-center gap-3 min-w-0">
          <PemprovLogo className="h-9 w-9 shrink-0" />
          <div className="min-w-0">
            <div className="font-display truncate text-sm font-bold leading-tight text-[#0F2942] dark:text-white sm:text-base">
              CMS Portal Multi-Sektor
            </div>
            <div className="truncate text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
              {isServerMode
                ? 'Pengaturan Sektor & Hak Akses Pengguna · PostgreSQL'
                : 'Pengaturan Sektor & Hak Akses Pengguna · Lokal (Simulasi)'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button variant="outline" size="sm" onClick={onBackToPortal} className="rounded-xl">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Kembali ke Portal</span>
          </Button>

          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
            aria-label={isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
          >
            {isDark ? (
              <Sun className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
            ) : (
              <Moon className="h-3.5 w-3.5 text-[#0F2942]" aria-hidden="true" />
            )}
          </button>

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

      <main className="mx-auto w-full max-w-[1280px] flex-1 space-y-6 px-4 py-7 sm:px-8">
        {/* Error Notice */}
        {errorMessage && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-200"
          >
            {errorMessage}
          </div>
        )}

        {/* Feedback Notice */}
        {notice && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-900/70 dark:bg-emerald-950/50 dark:text-emerald-200">
            <Check className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <span>{notice}</span>
          </div>
        )}

        {/* Controls Bar: RBAC-aware Segmented Tabs + Reset */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-200/85 bg-white p-1 shadow-xs dark:border-slate-800 dark:bg-[#0B1728]">
            {[
              canManageSectors && {
                id: 'sectors' as PortalCmsTab,
                label: `Kelola Sektor (${portalConfig.sectors.length})`,
                icon: Layers,
              },
              canManageUsers && {
                id: 'users' as PortalCmsTab,
                label: `Pengguna & Akses (${portalConfig.accounts.length})`,
                icon: Users,
              },
              canManageRbac && {
                id: 'rbac' as PortalCmsTab,
                label: 'Hak Akses (RBAC)',
                icon: ShieldCheck,
              },
              canViewAudit && {
                id: 'audit' as PortalCmsTab,
                label: 'Riwayat Perubahan',
                icon: History,
              },
            ]
              .filter(Boolean)
              .map((rawTab) => {
                const tab = rawTab as { id: PortalCmsTab; label: string; icon: typeof Layers };
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#0F2942] text-white dark:bg-[#0B6E52]'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
          </div>

          {canManageRbac && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setConfirmResetOpen(true)}
              className="rounded-lg self-start sm:self-auto"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Bawaan</span>
            </Button>
          )}
        </div>

        {/* Tab 1: Kelola Sektor */}
        {activeTab === 'sectors' && (
          <Card>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>Daftar Sektor Hilirisasi</CardTitle>
                <CardDescription className="mt-1">
                  Perubahan di sini otomatis memperbarui kartu pada Portal Multi-Sektor dan dropdown pindah sektor di sidebar.
                </CardDescription>
              </div>
              <Button variant="emerald" size="sm" onClick={openCreateSector} className="rounded-xl shrink-0">
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Tambah Sektor</span>
              </Button>
            </CardHeader>
            <CardContent className="px-0 pb-2">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Sektor</TableHead>
                    <TableHead>Status & Fase</TableHead>
                    <TableHead>OPD Pengampu</TableHead>
                    <TableHead>Wilayah Prioritas</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {portalConfig.sectors.map((sector) => {
                    const Icon = getSectorIcon(sector.id, sector.iconKey);
                    const isActive = sector.status === 'active';
                    return (
                      <TableRow key={sector.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${sector.accentBg}`}>
                              <Icon className={`h-4 w-4 ${sector.accentText}`} aria-hidden="true" />
                            </div>
                            <div className="min-w-0">
                              <div className="font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                                {sector.name}
                              </div>
                              <div className="font-mono-num text-[10.5px] text-slate-500 dark:text-slate-400">
                                kode: {sector.id}
                              </div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <span
                            className={`text-xs font-semibold ${
                              isActive
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {sector.phaseLabel}
                          </span>
                        </TableCell>
                        <TableCell className="text-xs text-slate-600 dark:text-slate-300">
                          {sector.leadAgency}
                        </TableCell>
                        <TableCell className="text-xs text-slate-600 dark:text-slate-400">
                          {sector.priorityRegions.join(', ') || '—'}
                        </TableCell>
                        <TableCell className="text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditSector(sector)}
                              className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
                              title="Edit sektor"
                              aria-label={`Edit ${sector.name}`}
                            >
                              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteSector(sector)}
                              disabled={sector.id === 'pangan'}
                              className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-700 disabled:opacity-30 disabled:cursor-not-allowed dark:text-slate-400 dark:hover:bg-rose-950/40 dark:hover:text-rose-300 cursor-pointer"
                              title={
                                sector.id === 'pangan'
                                  ? 'Sektor utama Pangan tidak dapat dihapus'
                                  : 'Hapus sektor'
                              }
                              aria-label={`Hapus ${sector.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}

        {/* Tab 2: Pengguna & Hak Akses Sektor */}
        {activeTab === 'users' && (
          <Card>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>Pengguna & Hak Akses Sektor</CardTitle>
                <CardDescription className="mt-1">
                  {isServerMode
                    ? 'Atur cakupan sektor dan peran tiap akun. Perubahan langsung tersimpan di PostgreSQL dan diterapkan ke server.'
                    : 'Atur cakupan sektor tiap akun. Perubahan langsung berlaku pada halaman login dan tampilan Portal adaptif.'}
                </CardDescription>
              </div>
              <Button variant="emerald" size="sm" onClick={openCreateUser} className="rounded-xl shrink-0">
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Tambah Pengguna</span>
              </Button>
            </CardHeader>
            <CardContent className="px-0 pb-2">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Pengguna</TableHead>
                    <TableHead>Peran & Unit</TableHead>
                    <TableHead>Sektor Diizinkan</TableHead>
                    <TableHead>Mode Tampilan</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {portalConfig.accounts.map((acc) => {
                    const isSelf = acc.email.toLowerCase() === user.email.toLowerCase();
                    const sectorNames = acc.allowedSectors
                      .map(
                        (id) =>
                          portalConfig.sectors.find((s) => s.id === id)?.shortName ?? id
                      )
                      .join(', ');
                    return (
                      <TableRow key={acc.email}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0B2135] text-[11px] font-bold text-[#34D399] dark:bg-emerald-950/70">
                              {getUserInitials(acc.name)}
                            </div>
                            <div className="min-w-0">
                              <div className="font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                                {acc.name}
                                {isSelf && (
                                  <span className="ml-1.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-400">
                                    (Anda)
                                  </span>
                                )}
                              </div>
                              <div className="font-mono-num text-[11px] text-slate-500 dark:text-slate-400">
                                {acc.email}
                              </div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-xs font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                            {acc.roleLabel}{' '}
                            <span className="text-[10.5px] font-semibold text-emerald-700 dark:text-emerald-400">
                              · {ROLE_META[acc.role]?.shortLabel ?? acc.role}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {acc.unit}
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-slate-600 dark:text-slate-300">
                          <span className="font-mono-num font-semibold text-slate-900 dark:text-white">
                            {acc.allowedSectors.length}
                          </span>{' '}
                          — {sectorNames}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{getRoutingPreviewLabel(acc.allowedSectors.length)}</span>
                          </span>
                        </TableCell>
                        <TableCell className="text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditUser(acc)}
                              className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
                              title="Edit pengguna"
                              aria-label={`Edit ${acc.name}`}
                            >
                              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteUser(acc)}
                              disabled={isSelf}
                              className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-700 disabled:opacity-30 disabled:cursor-not-allowed dark:text-slate-400 dark:hover:bg-rose-950/40 dark:hover:text-rose-300 cursor-pointer"
                              title={
                                isSelf
                                  ? 'Tidak dapat menghapus akun yang sedang aktif'
                                  : 'Hapus pengguna'
                              }
                              aria-label={`Hapus ${acc.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}

        {/* Tab 3: Matriks RBAC (Role-Based Access Control) */}
        {activeTab === 'rbac' && canManageRbac && (
          <Card>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>Matriks Hak Akses Berbasis Peran (RBAC)</CardTitle>
                <CardDescription className="mt-1">
                  Centang izin yang diperbolehkan untuk tiap peran. Perubahan langsung membatasi menu sidebar, akses Portal, serta tombol tambah/ubah/hapus di seluruh aplikasi.
                </CardDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleResetRbacDefault}
                className="rounded-lg shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset Matriks RBAC</span>
              </Button>
            </CardHeader>
            <CardContent className="px-0 pb-3">
              {/* Role Overview Strip */}
              <div className="grid grid-cols-1 gap-3 border-y border-slate-100 bg-slate-50/70 px-6 py-4 dark:border-slate-800/80 dark:bg-slate-900/35 sm:grid-cols-2 lg:grid-cols-4">
                {ALL_ROLES.map((roleId) => {
                  const meta = ROLE_META[roleId];
                  const userCount = portalConfig.accounts.filter((a) => a.role === roleId).length;
                  const permCount = (portalConfig.rolePermissions[roleId] ?? []).length;
                  return (
                    <div key={roleId} className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#0B1E30] dark:text-white">
                          {meta.shortLabel}
                        </span>
                        <span className="font-mono-num text-[10.5px] font-medium text-emerald-700 dark:text-emerald-400">
                          {userCount} akun · {permCount}/{PERMISSION_LIST.length} izin
                        </span>
                      </div>
                      <p className="text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                        {meta.description}
                      </p>
                    </div>
                  );
                })}
              </div>

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="min-w-[260px]">Izin Sistem / Fitur</TableHead>
                    {ALL_ROLES.map((roleId) => (
                      <TableHead key={roleId} className="text-center whitespace-nowrap">
                        {ROLE_META[roleId].shortLabel}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(['Dashboard & Laporan', 'CMS Data Sektor', 'Administrasi Portal'] as const).map(
                    (groupName) => (
                      <Fragment key={`group-${groupName}`}>
                        <TableRow
                          className="bg-slate-50/80 hover:bg-slate-50/80 dark:bg-slate-900/50 dark:hover:bg-slate-900/50"
                        >
                          <TableCell
                            colSpan={ALL_ROLES.length + 1}
                            className="py-2 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400"
                          >
                            {groupName}
                          </TableCell>
                        </TableRow>
                        {PERMISSION_LIST.filter((p) => p.group === groupName).map((perm) => (
                          <TableRow key={perm.key}>
                            <TableCell>
                              <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                                {perm.label}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                {perm.description}
                              </div>
                            </TableCell>
                            {ALL_ROLES.map((roleId) => {
                              const checked = (portalConfig.rolePermissions[roleId] ?? []).includes(
                                perm.key
                              );
                              const locked =
                                roleId === 'super_admin' && Boolean(perm.lockedForSuperAdmin);
                              return (
                                <TableCell key={roleId} className="text-center">
                                  <div className="inline-flex items-center justify-center">
                                    {locked ? (
                                      <span
                                        title="Izin ini dikunci untuk mencegah Super Admin terkunci dari sistem."
                                        className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-emerald-50 text-[#0B6E52] dark:bg-emerald-950/60 dark:text-emerald-400"
                                      >
                                        <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                                      </span>
                                    ) : (
                                      <input
                                        type="checkbox"
                                        checked={checked}
                                        onChange={() => handleToggleRolePermission(roleId, perm.key)}
                                        aria-label={`${perm.label} untuk ${ROLE_META[roleId].shortLabel}`}
                                        className="h-4 w-4 rounded border-slate-300 accent-[#0B6E52] cursor-pointer"
                                      />
                                    )}
                                  </div>
                                </TableCell>
                              );
                            })}
                          </TableRow>
                        ))}
                      </Fragment>
                    )
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}

        {/* Tab 4: Riwayat Perubahan */}
        {activeTab === 'audit' && canViewAudit && (
          <Card>
            <CardHeader>
              <CardTitle>Riwayat Perubahan Portal</CardTitle>
              <CardDescription>
                Catatan aktivitas penambahan, perubahan, dan penghapusan sektor maupun hak akses pengguna.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {portalConfig.auditLogs.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-500">
                  Belum ada catatan perubahan.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {portalConfig.auditLogs.map((log) => (
                    <div
                      key={log.id}
                      className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <span className="mr-2 text-[11px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                          {log.category}
                        </span>
                        <span className="text-xs text-slate-800 dark:text-slate-200">
                          {log.action}
                        </span>
                      </div>
                      <div className="shrink-0 text-[11px] text-slate-500 dark:text-slate-400">
                        {log.actor} ·{' '}
                        {new Date(log.timestamp).toLocaleString('id-ID', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </main>

      {/* Sector Create/Edit Modal */}
      <ModalDialog
        open={sectorModalOpen}
        onClose={() => setSectorModalOpen(false)}
        title={editingSectorId ? 'Edit Sektor Hilirisasi' : 'Tambah Sektor Baru'}
        description="Perubahan akan langsung tersinkronisasi ke halaman Portal dan dropdown sidebar."
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSaveSector} className="space-y-5">
          {sectorError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
              {sectorError}
            </div>
          )}

          {/* Live Preview Strip */}
          {(() => {
            const PreviewIcon = getSectorIcon(editingSectorId ?? 'custom', sectorForm.iconKey);
            const previewAccent = ACCENT_PRESETS[sectorForm.accentIndex] ?? ACCENT_PRESETS[0];
            return (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/80 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/50">
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${previewAccent.bg}`}>
                    <PreviewIcon className={`h-5 w-5 ${previewAccent.text}`} aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate font-display text-sm font-bold text-[#0F2942] dark:text-white">
                      {sectorForm.name.trim() || 'Nama Sektor Baru'}
                    </div>
                    <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {sectorForm.leadAgency.trim() || 'OPD Pengampu Provinsi Banten'}
                    </div>
                  </div>
                </div>
                <span
                  className={`shrink-0 text-[11px] font-semibold ${
                    sectorForm.status === 'active'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {sectorForm.phaseLabel.trim() || (sectorForm.status === 'active' ? 'Aktif' : 'Rencana')}
                </span>
              </div>
            );
          })()}

          <FormSection title="Identitas & Status Sektor">
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <FormField label="Nama Lengkap Sektor" required>
                <Input
                  value={sectorForm.name}
                  onChange={(e) => setSectorForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="mis. Pariwisata & Ekraf"
                  required
                />
              </FormField>
              <FormField label="Nama Singkat" hint="Dropdown">
                <Input
                  value={sectorForm.shortName}
                  onChange={(e) => setSectorForm((p) => ({ ...p, shortName: e.target.value }))}
                  placeholder="mis. Pariwisata"
                />
              </FormField>
              <FormField label="Status Modul">
                <Select
                  value={sectorForm.status}
                  onChange={(e) =>
                    setSectorForm((p) => ({
                      ...p,
                      status: e.target.value as SectorStatus,
                    }))
                  }
                >
                  <option value="active">Aktif (Bisa Dibuka)</option>
                  <option value="upcoming">Segera / Rencana</option>
                </Select>
              </FormField>
              <FormField label="Label Fase">
                <Input
                  value={sectorForm.phaseLabel}
                  onChange={(e) => setSectorForm((p) => ({ ...p, phaseLabel: e.target.value }))}
                  placeholder="Tahap 2 · Segera"
                />
              </FormField>
            </div>
          </FormSection>

          <FormSection title="Tampilan Visual">
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <FormField label="Ikon Sektor">
                <Select
                  value={sectorForm.iconKey}
                  onChange={(e) =>
                    setSectorForm((p) => ({
                      ...p,
                      iconKey: e.target.value as SectorIconKey,
                    }))
                  }
                >
                  {ICON_OPTIONS.map((opt) => (
                    <option key={opt.key} value={opt.key}>
                      {opt.label}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label="Warna Aksen">
                <div className="grid grid-cols-6 gap-1.5 pt-1">
                  {ACCENT_PRESETS.map((preset, idx) => {
                    const selected = sectorForm.accentIndex === idx;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => setSectorForm((p) => ({ ...p, accentIndex: idx }))}
                        title={preset.label}
                        aria-label={`Warna ${preset.label}`}
                        className={`flex h-8 w-full items-center justify-center rounded-xl border transition-all cursor-pointer ${
                          selected
                            ? 'border-[#0F2942] bg-slate-100 ring-2 ring-[#0F2942]/15 dark:border-emerald-400 dark:bg-slate-800 dark:ring-emerald-400/20'
                            : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900'
                        }`}
                      >
                        <span className={`h-3.5 w-3.5 rounded-full ${preset.swatch}`} />
                      </button>
                    );
                  })}
                </div>
              </FormField>
            </div>
          </FormSection>

          <FormSection title="OPD & Rencana Hilirisasi">
            <FormField label="OPD Pengampu">
              <Input
                value={sectorForm.leadAgency}
                onChange={(e) => setSectorForm((p) => ({ ...p, leadAgency: e.target.value }))}
                placeholder="mis. Dinas Pariwisata Provinsi Banten"
              />
            </FormField>

            <FormField label="Deskripsi Singkat">
              <Textarea
                rows={2}
                value={sectorForm.description}
                onChange={(e) => setSectorForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="Ringkasan fokus hilirisasi sektor..."
              />
            </FormField>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <FormField label="Wilayah Prioritas" hint="Pisah koma">
                <Input
                  value={sectorForm.priorityRegions}
                  onChange={(e) =>
                    setSectorForm((p) => ({ ...p, priorityRegions: e.target.value }))
                  }
                  placeholder="Kab. Pandeglang, Kab. Lebak"
                />
              </FormField>
              <FormField label="Komoditas Utama" hint="Pisah koma">
                <Input
                  value={sectorForm.plannedCommodities}
                  onChange={(e) =>
                    setSectorForm((p) => ({ ...p, plannedCommodities: e.target.value }))
                  }
                  placeholder="Padi, Jagung, Kelapa"
                />
              </FormField>
            </div>

            <FormField label="Target Produk Hilir" hint="Pisah koma">
              <Input
                value={sectorForm.targetOutputs}
                onChange={(e) => setSectorForm((p) => ({ ...p, targetOutputs: e.target.value }))}
                placeholder="Tepung Beras, VCO, Keripik"
              />
            </FormField>
          </FormSection>

          <FormActions>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-xl"
              onClick={() => setSectorModalOpen(false)}
            >
              Batal
            </Button>
            <Button type="submit" variant="emerald" size="sm" className="rounded-xl px-5">
              {editingSectorId ? 'Simpan Perubahan' : 'Tambahkan Sektor'}
            </Button>
          </FormActions>
        </form>
      </ModalDialog>

      {/* User Create/Edit Modal */}
      <ModalDialog
        open={userModalOpen}
        onClose={() => setUserModalOpen(false)}
        title={editingEmail ? 'Edit Pengguna & Hak Akses' : 'Tambah Pengguna Baru'}
        description="Tentukan sektor yang boleh diakses akun ini untuk mengatur routing Portal otomatis."
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleSaveUser} className="space-y-5">
          {userError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
              {userError}
            </div>
          )}

          <FormSection title="Identitas & Kredensial">
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <FormField label="Nama Lengkap" required>
                <Input
                  value={userForm.name}
                  onChange={(e) => setUserForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Nama pejabat / admin"
                  required
                />
              </FormField>
              <FormField label="Jabatan / Label Peran">
                <Input
                  value={userForm.roleLabel}
                  onChange={(e) => setUserForm((p) => ({ ...p, roleLabel: e.target.value }))}
                  placeholder="mis. Kepala Dinas"
                />
              </FormField>
              <FormField label="Email Kedinasan" required>
                <Input
                  type="email"
                  value={userForm.email}
                  onChange={(e) => setUserForm((p) => ({ ...p, email: e.target.value }))}
                  placeholder="nama@bantenprov.go.id"
                  disabled={Boolean(isServerMode && editingEmail)}
                  required
                />
              </FormField>
              <FormField
                label={isServerMode ? 'Kata Sandi' : 'Kata Sandi Simulasi'}
                hint={isServerMode && editingEmail ? 'Opsional' : undefined}
                required={!(isServerMode && editingEmail)}
              >
                <Input
                  type={isServerMode ? 'password' : 'text'}
                  autoComplete="new-password"
                  value={userForm.password}
                  onChange={(e) => setUserForm((p) => ({ ...p, password: e.target.value }))}
                  placeholder={
                    isServerMode && editingEmail
                      ? 'Kosongkan jika tidak diubah'
                      : isServerMode
                      ? 'Minimal 4 karakter'
                      : 'banten2026'
                  }
                  required={!(isServerMode && editingEmail)}
                />
              </FormField>
              <FormField label="Peran RBAC">
                <Select
                  value={userForm.role}
                  onChange={(e) => {
                    const nextRole = e.target.value as UserRole;
                    setUserForm((p) => ({
                      ...p,
                      role: nextRole,
                      roleLabel: p.roleLabel || ROLE_META[nextRole].label,
                    }));
                  }}
                >
                  {ALL_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {ROLE_META[r].label} ({ROLE_META[r].scopeBadge})
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label="Unit / OPD">
                <Input
                  value={userForm.unit}
                  onChange={(e) => setUserForm((p) => ({ ...p, unit: e.target.value }))}
                  placeholder="Dinas Provinsi Banten"
                />
              </FormField>
            </div>
            <p className="mt-2.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
              <strong className="text-slate-700 dark:text-slate-200">
                Hak izin peran {ROLE_META[userForm.role].shortLabel}:
              </strong>{' '}
              {ROLE_META[userForm.role].description}{' '}
              <span className="font-mono-num text-[#0B6E52] dark:text-emerald-400">
                ({(portalConfig.rolePermissions[userForm.role] ?? []).length}/{PERMISSION_LIST.length} izin aktif)
              </span>
            </p>
          </FormSection>

          <FormSection
            title={`Hak Akses Sektor (${userForm.allowedSectors.length} dipilih)`}
            description={`Mode tampilan otomatis: ${getRoutingPreviewLabel(userForm.allowedSectors.length)}`}
          >
            <div className="grid grid-cols-2 gap-2">
              {portalConfig.sectors.map((sector) => {
                const checked = userForm.allowedSectors.includes(sector.id);
                const SIcon = getSectorIcon(sector.id, sector.iconKey);
                return (
                  <label
                    key={sector.id}
                    className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-xs transition-all cursor-pointer select-none ${
                      checked
                        ? 'border-emerald-500/75 bg-emerald-50/75 font-semibold text-emerald-900 shadow-[0_2px_8px_-4px_rgba(0,168,112,0.45)] dark:border-emerald-600 dark:bg-emerald-950/45 dark:text-emerald-200'
                        : 'border-slate-200/90 bg-slate-50/60 text-slate-600 hover:border-slate-300 hover:bg-white dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-300'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleUserSector(sector.id)}
                      className="h-3.5 w-3.5 shrink-0 rounded accent-[#00A870]"
                    />
                    <SIcon
                      className={`h-3.5 w-3.5 shrink-0 ${
                        checked ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{sector.shortName}</span>
                  </label>
                );
              })}
            </div>
          </FormSection>

          <FormActions>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-xl"
              onClick={() => setUserModalOpen(false)}
            >
              Batal
            </Button>
            <Button type="submit" variant="emerald" size="sm" className="rounded-xl px-5">
              {editingEmail ? 'Simpan Perubahan' : 'Tambahkan Pengguna'}
            </Button>
          </FormActions>
        </form>
      </ModalDialog>

      {/* Reset Default Confirmation Modal */}
      <ModalDialog
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        title="Reset Pengaturan Portal?"
        description="Seluruh perubahan sektor dan akun tambahan akan dikembalikan ke konfigurasi bawaan."
        maxWidthClass="max-w-md"
      >
        <div className="flex items-center justify-end gap-2">
          <Button variant="outline" size="sm" onClick={() => setConfirmResetOpen(false)}>
            Batal
          </Button>
          <Button
            size="sm"
            className="bg-rose-600 text-white hover:bg-rose-700"
            onClick={handleResetDefault}
          >
            Ya, Reset Bawaan
          </Button>
        </div>
      </ModalDialog>
    </div>
  );
}
