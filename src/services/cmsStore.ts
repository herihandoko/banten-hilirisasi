import type {
  CommodityMeta,
  MonthlyProductionRecord,
  ProcessingIndustryUnit,
  RegionMeta,
} from '@/types/hilirisasi';
import {
  ALL_PRODUCTION_RECORDS,
  COMMODITIES,
  PROCESSING_INDUSTRIES,
  REGIONS,
} from '@/data/mockHilirisasiData';

export interface CmsAuditEntry {
  id: string;
  timestamp: string;
  module: 'Produksi' | 'Komoditas' | 'Industri' | 'Wilayah' | 'Sistem';
  action: 'Tambah' | 'Ubah' | 'Hapus' | 'Impor' | 'Reset';
  summary: string;
}

export interface CmsDataset {
  version: number;
  lastUpdatedAt: string;
  productionRecords: MonthlyProductionRecord[];
  commodities: CommodityMeta[];
  industries: ProcessingIndustryUnit[];
  regions: RegionMeta[];
  auditLog: CmsAuditEntry[];
}

const STORAGE_KEY = 'banten_hilirisasi_cms_v1';

export function createInitialCmsDataset(): CmsDataset {
  return {
    version: 1,
    lastUpdatedAt: new Date().toISOString(),
    productionRecords: ALL_PRODUCTION_RECORDS.map((r) => ({ ...r })),
    commodities: COMMODITIES.map((c) => ({
      ...c,
      processedOptions: [...c.processedOptions],
      valueChain: c.valueChain.map((v) => ({ ...v })),
    })),
    industries: PROCESSING_INDUSTRIES.map((i) => ({ ...i })),
    regions: REGIONS.map((reg) => ({
      ...reg,
      topCommodities: [...reg.topCommodities],
    })),
    auditLog: [
      {
        id: 'INIT-1',
        timestamp: new Date().toISOString(),
        module: 'Sistem',
        action: 'Reset',
        summary: 'Dataset simulasi awal Provinsi Banten dimuat (8 Kab/Kota, 9 Komoditas).',
      },
    ],
  };
}

export function loadCmsDataset(): CmsDataset {
  if (typeof window === 'undefined') {
    return createInitialCmsDataset();
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialCmsDataset();
    const parsed = JSON.parse(raw) as Partial<CmsDataset>;
    if (
      !parsed ||
      !Array.isArray(parsed.productionRecords) ||
      !Array.isArray(parsed.commodities) ||
      !Array.isArray(parsed.industries) ||
      !Array.isArray(parsed.regions)
    ) {
      return createInitialCmsDataset();
    }
    return {
      version: parsed.version ?? 1,
      lastUpdatedAt: parsed.lastUpdatedAt ?? new Date().toISOString(),
      productionRecords: parsed.productionRecords,
      commodities: parsed.commodities,
      industries: parsed.industries,
      regions: parsed.regions,
      auditLog: Array.isArray(parsed.auditLog) ? parsed.auditLog : [],
    };
  } catch {
    return createInitialCmsDataset();
  }
}

export function saveCmsDataset(dataset: CmsDataset): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(dataset));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function appendAuditLog(
  currentLog: CmsAuditEntry[],
  module: CmsAuditEntry['module'],
  action: CmsAuditEntry['action'],
  summary: string
): CmsAuditEntry[] {
  const entry: CmsAuditEntry = {
    id: `LOG-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    module,
    action,
    summary,
  };
  return [entry, ...currentLog].slice(0, 60);
}
