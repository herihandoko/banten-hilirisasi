import type { AuthUser, DemoAccount } from '@/services/authStore';
import type { CmsDataset } from '@/services/cmsStore';
import type { PortalAuditEntry, PortalConfig } from '@/services/portalStore';
import type { SectorMeta } from '@/data/sectors';
import type { RolePermissionMatrix } from '@/services/rbac';
import {
  createEmptyMarketPricesPayload,
  normalizeBapanasResponse,
} from '@/services/bapanasNormalizer';
import type {
  MarketPricesPayload,
  PriceLevelId,
  RawBapanasResponse,
} from '@/types/marketPrices';

export type ApiMode = 'postgres' | 'local';

// Strictly held in JS memory only (never written to localStorage or sessionStorage).
let inMemoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryToken = token;
}

export function clearAuthToken(): void {
  inMemoryToken = null;
}

export function hasAuthToken(): boolean {
  return Boolean(inMemoryToken);
}

async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (inMemoryToken) {
    headers.set('Authorization', `Bearer ${inMemoryToken}`);
  }

  const res = await fetch(path, {
    ...options,
    headers,
  });

  const contentType = res.headers.get('content-type') ?? '';
  const data = contentType.includes('application/json') ? await res.json() : null;

  if (!res.ok) {
    const message =
      data && typeof data === 'object' && 'error' in data && typeof data.error === 'string'
        ? data.error
        : `Permintaan gagal (${res.status}).`;
    throw new Error(message);
  }

  return data as T;
}

export async function checkApiMode(): Promise<ApiMode> {
  try {
    const res = await fetch('/api/health', { cache: 'no-store' });
    if (!res.ok) return 'local';
    const contentType = res.headers.get('content-type') ?? '';
    if (!contentType.includes('application/json')) return 'local';
    const data = (await res.json()) as { ok?: boolean; mode?: string };
    if (data?.mode === 'postgres') return 'postgres';
    return 'local';
  } catch {
    return 'local';
  }
}

export interface ApiPortalResponse {
  sectors: SectorMeta[];
  rolePermissions: RolePermissionMatrix;
  accounts: Array<Omit<DemoAccount, 'password'>>;
  auditLogs: PortalAuditEntry[];
}

function mapServerPortalToConfig(data: ApiPortalResponse): PortalConfig {
  return {
    sectors: data.sectors,
    rolePermissions: data.rolePermissions,
    accounts: data.accounts.map((acc) => ({
      ...acc,
      password: '',
    })),
    auditLogs: data.auditLogs ?? [],
  };
}

export async function apiLogin(
  email: string,
  password: string
): Promise<{ user: AuthUser }> {
  const result = await apiRequest<{ token: string; user: AuthUser }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  setAuthToken(result.token);
  return { user: result.user };
}

export async function apiLogout(): Promise<void> {
  try {
    if (inMemoryToken) {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    }
  } finally {
    clearAuthToken();
  }
}

export async function apiFetchPortal(): Promise<PortalConfig> {
  const data = await apiRequest<ApiPortalResponse>('/api/portal');
  return mapServerPortalToConfig(data);
}

export async function apiSavePortal(config: PortalConfig): Promise<PortalConfig> {
  const data = await apiRequest<ApiPortalResponse>('/api/portal', {
    method: 'PUT',
    body: JSON.stringify(config),
  });
  return mapServerPortalToConfig(data);
}

export async function apiResetPortal(): Promise<PortalConfig> {
  const data = await apiRequest<ApiPortalResponse>('/api/portal/reset', {
    method: 'POST',
  });
  return mapServerPortalToConfig(data);
}

export async function apiFetchCms(): Promise<CmsDataset> {
  return apiRequest<CmsDataset>('/api/cms');
}

export async function apiSaveCms(dataset: CmsDataset): Promise<CmsDataset> {
  return apiRequest<CmsDataset>('/api/cms', {
    method: 'PUT',
    body: JSON.stringify(dataset),
  });
}

export async function apiResetCms(): Promise<CmsDataset> {
  return apiRequest<CmsDataset>('/api/cms/reset', {
    method: 'POST',
  });
}

export interface ApiMarketPricesSyncResponse extends MarketPricesPayload {
  syncResult: {
    succeededLevels: PriceLevelId[];
    failedLevels: Array<{ levelHargaId: PriceLevelId; reason: string }>;
  };
}

export async function apiFetchMarketPrices(): Promise<MarketPricesPayload> {
  return apiRequest<MarketPricesPayload>('/api/market-prices');
}

export async function apiSyncMarketPrices(): Promise<ApiMarketPricesSyncResponse> {
  return apiRequest<ApiMarketPricesSyncResponse>('/api/market-prices/sync', {
    method: 'POST',
  });
}

export async function loadLocalBapanasSnapshot(): Promise<MarketPricesPayload> {
  try {
    const res = await fetch('/assets/aistudio/harga-pangan-banten_03c007ab.json', {
      cache: 'no-store',
    });
    if (!res.ok) return createEmptyMarketPricesPayload('snapshot');
    const raw = (await res.json()) as RawBapanasResponse;
    const normalized = normalizeBapanasResponse(raw, 1);
    const payload = createEmptyMarketPricesPayload('snapshot');
    payload.provinceName = normalized.provinceName;
    payload.levels[1] = normalized.items;
    payload.syncMeta[1] = {
      levelHargaId: 1,
      levelLabel: 'Produsen',
      sourceDateLabel: normalized.sourceDateLabel,
      priceDate: normalized.priceDate,
      lastSyncedAt: null,
      lastStatus: 'snapshot',
      lastMessage: 'Snapshot lokal Bapanas Provinsi Banten (tingkat Produsen).',
    };
    return payload;
  } catch {
    return createEmptyMarketPricesPayload('snapshot');
  }
}
