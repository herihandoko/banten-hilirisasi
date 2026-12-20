import { BANTEN_SECTORS, type SectorMeta } from '@/data/sectors';
import { DEMO_ACCOUNTS, type DemoAccount } from '@/services/authStore';
import {
  cloneRolePermissions,
  DEFAULT_ROLE_PERMISSIONS,
  normalizeRole,
  type RolePermissionMatrix,
} from '@/services/rbac';

export interface PortalAuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  category: 'Sektor' | 'Pengguna' | 'RBAC' | 'Sistem';
  action: string;
}

export interface PortalConfig {
  sectors: SectorMeta[];
  accounts: DemoAccount[];
  rolePermissions: RolePermissionMatrix;
  auditLogs: PortalAuditEntry[];
}

const PORTAL_STORAGE_KEY = 'banten_hilirisasi_portal_v1';

export function createInitialPortalConfig(): PortalConfig {
  return {
    sectors: BANTEN_SECTORS.map((s) => ({
      ...s,
      priorityRegions: [...s.priorityRegions],
      plannedCommodities: [...s.plannedCommodities],
      targetOutputs: [...s.targetOutputs],
    })),
    accounts: DEMO_ACCOUNTS.map((a) => ({
      ...a,
      allowedSectors: [...a.allowedSectors],
    })),
    rolePermissions: cloneRolePermissions(DEFAULT_ROLE_PERMISSIONS),
    auditLogs: [
      {
        id: 'init-1',
        timestamp: new Date().toISOString(),
        actor: 'Sistem Portal',
        category: 'Sistem',
        action:
          'Inisialisasi 6 sektor strategis, 4 peran RBAC, dan 4 akun demo bawaan Provinsi Banten.',
      },
    ],
  };
}

export function loadPortalConfig(): PortalConfig {
  if (typeof window === 'undefined') return createInitialPortalConfig();
  try {
    const raw = window.localStorage.getItem(PORTAL_STORAGE_KEY);
    if (!raw) return createInitialPortalConfig();
    const parsed = JSON.parse(raw) as Partial<PortalConfig>;
    if (!Array.isArray(parsed.sectors) || parsed.sectors.length === 0) {
      return createInitialPortalConfig();
    }
    if (!Array.isArray(parsed.accounts) || parsed.accounts.length === 0) {
      return createInitialPortalConfig();
    }

    const migratedAccounts: DemoAccount[] = parsed.accounts.map((acc) => ({
      ...acc,
      role: normalizeRole(acc.role as string | undefined),
      allowedSectors: Array.isArray(acc.allowedSectors) ? acc.allowedSectors : ['pangan'],
    }));

    // Ensure the built-in viewer demo account is available if upgrading from an older config
    if (!migratedAccounts.some((a) => a.email.toLowerCase() === 'viewer@bantenprov.go.id')) {
      const viewerDefault = DEMO_ACCOUNTS.find(
        (a) => a.email.toLowerCase() === 'viewer@bantenprov.go.id'
      );
      if (viewerDefault) {
        migratedAccounts.push({
          ...viewerDefault,
          allowedSectors: [...viewerDefault.allowedSectors],
        });
      }
    }

    const mergedPermissions: RolePermissionMatrix = parsed.rolePermissions
      ? {
          super_admin: Array.isArray(parsed.rolePermissions.super_admin)
            ? Array.from(new Set([...parsed.rolePermissions.super_admin, 'portal:manage_rbac']))
            : [...DEFAULT_ROLE_PERMISSIONS.super_admin],
          kepala_opd: Array.isArray(parsed.rolePermissions.kepala_opd)
            ? parsed.rolePermissions.kepala_opd
            : [...DEFAULT_ROLE_PERMISSIONS.kepala_opd],
          admin_cms: Array.isArray(parsed.rolePermissions.admin_cms)
            ? parsed.rolePermissions.admin_cms
            : [...DEFAULT_ROLE_PERMISSIONS.admin_cms],
          viewer: Array.isArray(parsed.rolePermissions.viewer)
            ? parsed.rolePermissions.viewer
            : [...DEFAULT_ROLE_PERMISSIONS.viewer],
        }
      : cloneRolePermissions(DEFAULT_ROLE_PERMISSIONS);

    return {
      sectors: parsed.sectors,
      accounts: migratedAccounts,
      rolePermissions: mergedPermissions,
      auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
    };
  } catch {
    return createInitialPortalConfig();
  }
}

export function savePortalConfig(config: PortalConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PORTAL_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // ignore storage quota errors
  }
}

export function appendPortalAudit(
  config: PortalConfig,
  actor: string,
  category: PortalAuditEntry['category'],
  action: string
): PortalAuditEntry[] {
  const entry: PortalAuditEntry = {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    actor,
    category,
    action,
  };
  return [entry, ...config.auditLogs].slice(0, 60);
}
