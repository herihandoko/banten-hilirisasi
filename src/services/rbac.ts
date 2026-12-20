export type UserRole = 'super_admin' | 'kepala_opd' | 'admin_cms' | 'viewer';

export type PermissionKey =
  | 'dashboard:view'
  | 'report:export'
  | 'cms:view'
  | 'cms:create'
  | 'cms:edit'
  | 'cms:delete'
  | 'portal:manage_sectors'
  | 'portal:manage_users'
  | 'portal:manage_rbac'
  | 'audit:view';

export type RolePermissionMatrix = Record<UserRole, PermissionKey[]>;

export interface RoleMeta {
  id: UserRole;
  label: string;
  shortLabel: string;
  description: string;
  scopeBadge: string;
}

export interface PermissionMeta {
  key: PermissionKey;
  group: 'Dashboard & Laporan' | 'CMS Data Sektor' | 'Administrasi Portal';
  label: string;
  description: string;
  lockedForSuperAdmin?: boolean;
}

export const ALL_ROLES: UserRole[] = [
  'super_admin',
  'kepala_opd',
  'admin_cms',
  'viewer',
];

export const ROLE_META: Record<UserRole, RoleMeta> = {
  super_admin: {
    id: 'super_admin',
    label: 'Super Admin Portal',
    shortLabel: 'Super Admin',
    description:
      'Kontrol penuh lintas sektor, konfigurasi portal, manajemen pengguna, matriks RBAC, dan data CMS.',
    scopeBadge: 'Akses Penuh',
  },
  kepala_opd: {
    id: 'kepala_opd',
    label: 'Kepala OPD / Eksekutif',
    shortLabel: 'Kepala OPD',
    description:
      'Memantau dashboard, analisis peta, dan mengekspor laporan lintas sektor sesuai penugasan tanpa mengubah data.',
    scopeBadge: 'Pantau & Ekspor',
  },
  admin_cms: {
    id: 'admin_cms',
    label: 'Operator CMS Sektor',
    shortLabel: 'Admin CMS',
    description:
      'Mengelola data produksi, komoditas, industri, dan profil wilayah pada sektor yang ditugaskan.',
    scopeBadge: 'Kelola Data',
  },
  viewer: {
    id: 'viewer',
    label: 'Analis / Viewer',
    shortLabel: 'Viewer',
    description:
      'Akses baca saja untuk meninjau indikator dashboard, grafik, dan peta persebaran.',
    scopeBadge: 'Baca Saja',
  },
};

export const PERMISSION_LIST: PermissionMeta[] = [
  {
    key: 'dashboard:view',
    group: 'Dashboard & Laporan',
    label: 'Lihat Dashboard & Peta',
    description: 'Mengakses ringkasan eksekutif, grafik komoditas, dan peta persebaran wilayah.',
  },
  {
    key: 'report:export',
    group: 'Dashboard & Laporan',
    label: 'Ekspor Laporan & Backup',
    description: 'Mengunduh template Excel, laporan, dan file backup JSON.',
  },
  {
    key: 'cms:view',
    group: 'CMS Data Sektor',
    label: 'Buka Menu CMS Sektor',
    description: 'Menampilkan menu Kelola Data (CMS) pada sidebar dashboard sektor.',
  },
  {
    key: 'cms:create',
    group: 'CMS Data Sektor',
    label: 'Tambah & Impor Data',
    description: 'Menambahkan entri produksi/industri baru dan mengimpor Excel.',
  },
  {
    key: 'cms:edit',
    group: 'CMS Data Sektor',
    label: 'Ubah Data Sektor',
    description: 'Memperbarui data produksi, komoditas, industri, dan profil wilayah.',
  },
  {
    key: 'cms:delete',
    group: 'CMS Data Sektor',
    label: 'Hapus & Reset Data',
    description: 'Menghapus entri data dan mereset simulasi ke konfigurasi awal.',
  },
  {
    key: 'portal:manage_sectors',
    group: 'Administrasi Portal',
    label: 'Kelola Daftar Sektor',
    description: 'Menambah, mengedit, atau menghapus modul sektor pada Portal Multi-Sektor.',
  },
  {
    key: 'portal:manage_users',
    group: 'Administrasi Portal',
    label: 'Kelola Pengguna & Penugasan',
    description: 'Mengatur akun, peran RBAC, dan cakupan sektor tiap pengguna.',
  },
  {
    key: 'portal:manage_rbac',
    group: 'Administrasi Portal',
    label: 'Kelola Matriks RBAC',
    description: 'Mengubah izin akses untuk setiap peran di seluruh sistem.',
    lockedForSuperAdmin: true,
  },
  {
    key: 'audit:view',
    group: 'Administrasi Portal',
    label: 'Lihat Riwayat Audit',
    description: 'Meninjau log aktivitas perubahan portal, pengguna, dan RBAC.',
  },
];

export const DEFAULT_ROLE_PERMISSIONS: RolePermissionMatrix = {
  super_admin: [
    'dashboard:view',
    'report:export',
    'cms:view',
    'cms:create',
    'cms:edit',
    'cms:delete',
    'portal:manage_sectors',
    'portal:manage_users',
    'portal:manage_rbac',
    'audit:view',
  ],
  kepala_opd: ['dashboard:view', 'report:export', 'audit:view'],
  admin_cms: [
    'dashboard:view',
    'report:export',
    'cms:view',
    'cms:create',
    'cms:edit',
  ],
  viewer: ['dashboard:view'],
};

export function cloneRolePermissions(
  matrix: RolePermissionMatrix = DEFAULT_ROLE_PERMISSIONS
): RolePermissionMatrix {
  return {
    super_admin: [...(matrix.super_admin ?? DEFAULT_ROLE_PERMISSIONS.super_admin)],
    kepala_opd: [...(matrix.kepala_opd ?? DEFAULT_ROLE_PERMISSIONS.kepala_opd)],
    admin_cms: [...(matrix.admin_cms ?? DEFAULT_ROLE_PERMISSIONS.admin_cms)],
    viewer: [...(matrix.viewer ?? DEFAULT_ROLE_PERMISSIONS.viewer)],
  };
}

/**
 * Safely migrate legacy role strings ('eksekutif' | 'admin') stored in earlier browser sessions.
 */
export function normalizeRole(raw: string | undefined): UserRole {
  if (raw === 'super_admin' || raw === 'kepala_opd' || raw === 'admin_cms' || raw === 'viewer') {
    return raw;
  }
  if (raw === 'eksekutif') return 'super_admin';
  if (raw === 'admin') return 'admin_cms';
  return 'viewer';
}

export function hasPermission(
  role: UserRole | undefined,
  permission: PermissionKey,
  matrix: RolePermissionMatrix = DEFAULT_ROLE_PERMISSIONS
): boolean {
  if (!role) return false;
  const normalized = normalizeRole(role);
  const perms = matrix[normalized] ?? DEFAULT_ROLE_PERMISSIONS[normalized] ?? [];
  return perms.includes(permission);
}

export function canAccessPortalCms(
  role: UserRole | undefined,
  matrix: RolePermissionMatrix = DEFAULT_ROLE_PERMISSIONS
): boolean {
  return (
    hasPermission(role, 'portal:manage_sectors', matrix) ||
    hasPermission(role, 'portal:manage_users', matrix) ||
    hasPermission(role, 'portal:manage_rbac', matrix) ||
    hasPermission(role, 'audit:view', matrix)
  );
}
