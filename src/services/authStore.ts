import type { SectorId } from '@/data/sectors';
import { normalizeRole, ROLE_META, type UserRole } from '@/services/rbac';

export type { UserRole };

export interface AuthUser {
  email: string;
  name: string;
  role: UserRole;
  roleLabel: string;
  unit: string;
  allowedSectors: SectorId[];
  accessSummary: string;
  loggedInAt: string;
}

export interface DemoAccount {
  email: string;
  password: string;
  name: string;
  role: UserRole;
  roleLabel: string;
  unit: string;
  allowedSectors: SectorId[];
  accessSummary: string;
}

const ALL_SECTOR_IDS: SectorId[] = [
  'pangan',
  'perikanan',
  'perkebunan',
  'peternakan',
  'manufaktur',
  'energi',
];

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    email: 'eksekutif@bantenprov.go.id',
    password: 'banten2026',
    name: 'Dr. H. Ahmad Fauzi',
    role: 'super_admin',
    roleLabel: 'Super Admin Portal',
    unit: 'Sekretariat Daerah Provinsi Banten',
    allowedSectors: ALL_SECTOR_IDS,
    accessSummary: 'Super Admin · Portal 6 Sektor & RBAC',
  },
  {
    email: 'pertanian@bantenprov.go.id',
    password: 'pertanian2026',
    name: 'Ir. Budi Santoso',
    role: 'kepala_opd',
    roleLabel: 'Kepala Dinas Pertanian',
    unit: 'Dinas Pertanian Provinsi Banten',
    allowedSectors: ['pangan', 'perkebunan'],
    accessSummary: 'Kepala OPD · 2 Sektor (Pantau & Ekspor)',
  },
  {
    email: 'admin@bantenprov.go.id',
    password: 'admin2026',
    name: 'Rina Kusuma',
    role: 'admin_cms',
    roleLabel: 'Operator CMS Pangan',
    unit: 'Dinas Pertanian & Ketahanan Pangan',
    allowedSectors: ['pangan'],
    accessSummary: 'Admin CMS · Khusus Sektor Pangan',
  },
  {
    email: 'viewer@bantenprov.go.id',
    password: 'viewer2026',
    name: 'Dewi Kartika',
    role: 'viewer',
    roleLabel: 'Analis / Viewer',
    unit: 'Bappeda Provinsi Banten',
    allowedSectors: ['pangan'],
    accessSummary: 'Viewer · Baca Saja (Tanpa CMS)',
  },
];

const AUTH_STORAGE_KEY = 'banten_hilirisasi_auth_v1';

export function isMultiSectorUser(user: AuthUser): boolean {
  return user.allowedSectors.length > 1;
}

export function loadAuthSession(): AuthUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw =
      window.localStorage.getItem(AUTH_STORAGE_KEY) ??
      window.sessionStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthUser> & { role?: string };
    if (!parsed?.email || !parsed?.name || !parsed?.role) return null;

    const role = normalizeRole(parsed.role);
    const fallbackSectors: SectorId[] =
      role === 'super_admin' ? ALL_SECTOR_IDS : ['pangan'];
    const allowedSectors =
      Array.isArray(parsed.allowedSectors) && parsed.allowedSectors.length > 0
        ? parsed.allowedSectors
        : fallbackSectors;

    return {
      email: parsed.email,
      name: parsed.name,
      role,
      roleLabel: parsed.roleLabel ?? ROLE_META[role].label,
      unit: parsed.unit ?? 'Pemerintah Provinsi Banten',
      allowedSectors,
      accessSummary:
        parsed.accessSummary ??
        (allowedSectors.length > 1
          ? `${ROLE_META[role].shortLabel} · Portal ${allowedSectors.length} Sektor`
          : `${ROLE_META[role].shortLabel} · Khusus Sektor Pangan`),
      loggedInAt: parsed.loggedInAt ?? new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function saveAuthSession(user: AuthUser, rememberMe: boolean): void {
  if (typeof window === 'undefined') return;
  const serialized = JSON.stringify(user);
  if (rememberMe) {
    window.localStorage.setItem(AUTH_STORAGE_KEY, serialized);
    window.sessionStorage.removeItem(AUTH_STORAGE_KEY);
  } else {
    window.sessionStorage.setItem(AUTH_STORAGE_KEY, serialized);
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
  }
}

export function clearAuthSession(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(AUTH_STORAGE_KEY);
  window.sessionStorage.removeItem(AUTH_STORAGE_KEY);
}

export function authenticateDemoUser(
  emailInput: string,
  passwordInput: string,
  accounts: DemoAccount[] = DEMO_ACCOUNTS
): { user: AuthUser | null; error: string | null } {
  const email = emailInput.trim().toLowerCase();
  const password = passwordInput.trim();

  if (!email) {
    return { user: null, error: 'Silakan masukkan alamat email kedinasan.' };
  }
  if (!password) {
    return { user: null, error: 'Silakan masukkan kata sandi.' };
  }

  const match = accounts.find(
    (acc) => acc.email.toLowerCase() === email && acc.password === password
  );

  if (!match) {
    return {
      user: null,
      error:
        'Email atau kata sandi tidak sesuai. Gunakan akun simulasi yang tersedia di bawah.',
    };
  }

  const role = normalizeRole(match.role);

  return {
    user: {
      email: match.email,
      name: match.name,
      role,
      roleLabel: match.roleLabel,
      unit: match.unit,
      allowedSectors: match.allowedSectors,
      accessSummary: match.accessSummary,
      loggedInAt: new Date().toISOString(),
    },
    error: null,
  };
}

export function getUserInitials(name: string): string {
  const cleaned = name
    .replace(/^(Dr\.|Ir\.|H\.|Hj\.)\s*/gi, '')
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'PB';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
