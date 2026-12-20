import { BANTEN_SECTORS, type SectorMeta } from '@/data/sectors';
import { DEMO_ACCOUNTS, type DemoAccount } from '@/services/authStore';

export interface PortalAuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  category: 'Sektor' | 'Pengguna' | 'Sistem';
  action: string;
}

export interface PortalConfig {
  sectors: SectorMeta[];
  accounts: DemoAccount[];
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
    auditLogs: [
      {
        id: 'init-1',
        timestamp: new Date().toISOString(),
        actor: 'Sistem Portal',
        category: 'Sistem',
        action: 'Inisialisasi 6 sektor strategis dan 3 akun demo bawaan Provinsi Banten.',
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
    return {
      sectors: parsed.sectors,
      accounts: parsed.accounts,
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
