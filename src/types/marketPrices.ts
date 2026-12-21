export type PriceLevelId = 1 | 2 | 3;

export type MarketPriceStatus = 'active' | 'newly_reported' | 'unavailable';

export type MarketPriceSectorGroup = 'pangan' | 'peternakan' | 'perkebunan' | 'lainnya';

export interface MarketPriceItem {
  levelHargaId: PriceLevelId;
  levelLabel: string;
  bapanasId: number;
  canonicalKey: string;
  name: string;
  sectorGroup: MarketPriceSectorGroup;
  internalCommodityId: string | null;
  unit: string;
  today: number;
  yesterday: number;
  yesterdayDate: string | null;
  gap: number;
  gapPercentage: number;
  gapChange: 'up' | 'down' | 'no_change';
  status: MarketPriceStatus;
  priceDate: string;
  sourceDateLabel: string;
  fetchedAt: string;
}

export interface MarketPriceLevelSyncMeta {
  levelHargaId: PriceLevelId;
  levelLabel: string;
  sourceDateLabel: string | null;
  priceDate: string | null;
  lastSyncedAt: string | null;
  lastStatus: 'success' | 'snapshot' | 'fallback' | 'error' | 'never';
  lastMessage: string | null;
}

export interface MarketPricesPayload {
  source: 'postgres' | 'snapshot';
  provinceName: string;
  levels: Record<PriceLevelId, MarketPriceItem[]>;
  syncMeta: Record<PriceLevelId, MarketPriceLevelSyncMeta>;
}

export interface MarketPriceHistoryPoint {
  priceDate: string;
  levelHargaId: PriceLevelId;
  today: number;
}

export interface RawBapanasItem {
  id?: unknown;
  name?: unknown;
  satuan?: unknown;
  today?: unknown;
  yesterday?: unknown;
  yesterday_date?: unknown;
  gap?: unknown;
  gap_percentage?: unknown;
  gap_change?: unknown;
}

export interface RawBapanasResponse {
  status?: unknown;
  message?: unknown;
  data?: RawBapanasItem[];
  request_data?: Array<{
    nasional?: unknown;
    today?: unknown;
    yesterday?: unknown;
    level_harga_desc?: unknown;
  }>;
}

export const PRICE_LEVEL_LABELS: Record<PriceLevelId, string> = {
  1: 'Produsen',
  2: 'Pedagang Grosir',
  3: 'Konsumen',
};

export const PRICE_LEVEL_SHORT_LABELS: Record<PriceLevelId, string> = {
  1: 'Produsen',
  2: 'Grosir',
  3: 'Konsumen',
};

export const ALL_PRICE_LEVELS: PriceLevelId[] = [1, 2, 3];
