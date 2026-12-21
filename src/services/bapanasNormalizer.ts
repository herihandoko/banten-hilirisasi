import {
  ALL_PRICE_LEVELS,
  PRICE_LEVEL_LABELS,
  type MarketPriceItem,
  type MarketPriceLevelSyncMeta,
  type MarketPriceSectorGroup,
  type MarketPricesPayload,
  type MarketPriceStatus,
  type PriceLevelId,
  type RawBapanasItem,
  type RawBapanasResponse,
} from '../types/marketPrices.js';

const INDONESIAN_MONTHS: Record<string, string> = {
  januari: '01',
  februari: '02',
  maret: '03',
  april: '04',
  mei: '05',
  juni: '06',
  juli: '07',
  agustus: '08',
  september: '09',
  oktober: '10',
  november: '11',
  desember: '12',
};

export function normalizePriceUnit(raw: unknown): string {
  const s = String(raw ?? '').trim().toLowerCase();
  if (s.includes('liter') || s.includes('/l')) return 'Rp/liter';
  return 'Rp/kg';
}

export function parseIndonesianDateToIso(label: string | null | undefined): string | null {
  if (!label) return null;
  const cleaned = label.trim().toLowerCase();
  // Match "20 Desember 2026"
  const matchWord = cleaned.match(/^(\d{1,2})\s+([a-z]+)\s+(\d{4})$/);
  if (matchWord) {
    const day = matchWord[1].padStart(2, '0');
    const month = INDONESIAN_MONTHS[matchWord[2]];
    const year = matchWord[3];
    if (month) return `${year}-${month}-${day}`;
  }
  // Match "19-12-2026"
  const matchDash = cleaned.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
  if (matchDash) {
    return `${matchDash[3]}-${matchDash[2].padStart(2, '0')}-${matchDash[1].padStart(2, '0')}`;
  }
  // Already ISO "2026-12-20"
  const matchIso = cleaned.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (matchIso) return cleaned;
  return null;
}

export function classifyCommodity(rawName: string): {
  canonicalKey: string;
  sectorGroup: MarketPriceSectorGroup;
  internalCommodityId: string | null;
} {
  const lower = rawName.toLowerCase().trim();

  // Padi / Beras chain
  if (lower.includes('gkp')) {
    return { canonicalKey: 'gkp', sectorGroup: 'pangan', internalCommodityId: 'padi' };
  }
  if (lower.includes('gkg')) {
    return { canonicalKey: 'gkg', sectorGroup: 'pangan', internalCommodityId: 'padi' };
  }
  if (lower.includes('beras medium')) {
    return { canonicalKey: 'beras_medium', sectorGroup: 'pangan', internalCommodityId: 'padi' };
  }
  if (lower.includes('beras premium')) {
    return { canonicalKey: 'beras_premium', sectorGroup: 'pangan', internalCommodityId: 'padi' };
  }
  if (lower.includes('beras sphp')) {
    return { canonicalKey: 'beras_sphp', sectorGroup: 'pangan', internalCommodityId: 'padi' };
  }

  // Other Sektor Pangan commodities
  if (lower.includes('jagung')) {
    return { canonicalKey: 'jagung_pipilan', sectorGroup: 'pangan', internalCommodityId: 'jagung' };
  }
  if (lower.includes('kedelai')) {
    return { canonicalKey: 'kedelai_lokal', sectorGroup: 'pangan', internalCommodityId: 'kedelai' };
  }
  if (lower.includes('bawang merah')) {
    return { canonicalKey: 'bawang_merah', sectorGroup: 'pangan', internalCommodityId: 'bawang_merah' };
  }
  if (lower.includes('bawang putih')) {
    return { canonicalKey: 'bawang_putih', sectorGroup: 'pangan', internalCommodityId: null };
  }
  if (lower.includes('cabai merah keriting')) {
    return { canonicalKey: 'cabai_merah_keriting', sectorGroup: 'pangan', internalCommodityId: 'cabai' };
  }
  if (lower.includes('cabai merah besar')) {
    return { canonicalKey: 'cabai_merah_besar', sectorGroup: 'pangan', internalCommodityId: 'cabai' };
  }
  if (lower.includes('cabai rawit merah')) {
    return { canonicalKey: 'cabai_rawit_merah', sectorGroup: 'pangan', internalCommodityId: 'cabai' };
  }

  // Peternakan (bonus for future sector)
  if (lower.includes('sapi')) {
    return { canonicalKey: 'sapi_daging', sectorGroup: 'peternakan', internalCommodityId: null };
  }
  if (lower.includes('ayam ras pedaging') || lower.includes('daging ayam ras')) {
    return { canonicalKey: 'ayam_ras', sectorGroup: 'peternakan', internalCommodityId: null };
  }
  if (lower.includes('telur ayam ras')) {
    return { canonicalKey: 'telur_ayam_ras', sectorGroup: 'peternakan', internalCommodityId: null };
  }

  // Perkebunan / Industri Pangan
  if (lower.includes('gula')) {
    return { canonicalKey: 'gula_konsumsi', sectorGroup: 'perkebunan', internalCommodityId: null };
  }
  if (lower.includes('minyak goreng')) {
    const slug = lower.includes('kita')
      ? 'minyak_kita'
      : lower.includes('curah')
      ? 'minyak_curah'
      : 'minyak_kemasan';
    return { canonicalKey: slug, sectorGroup: 'perkebunan', internalCommodityId: null };
  }

  const slug = lower.replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  return { canonicalKey: slug || 'komoditas', sectorGroup: 'lainnya', internalCommodityId: null };
}

function toSafeNumber(val: unknown): number {
  const n = Number(val);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

function toSafeSignedNumber(val: unknown): number {
  const n = Number(val);
  return Number.isFinite(n) ? n : 0;
}

export function normalizeBapanasResponse(
  raw: RawBapanasResponse,
  levelHargaId: PriceLevelId,
  fetchedAt = new Date().toISOString()
): {
  items: MarketPriceItem[];
  sourceDateLabel: string;
  priceDate: string;
  provinceName: string;
} {
  const reqMeta = Array.isArray(raw.request_data) ? raw.request_data[0] : undefined;
  const sourceDateLabel =
    typeof reqMeta?.today === 'string' && reqMeta.today.trim()
      ? reqMeta.today.trim()
      : new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  const priceDate =
    parseIndonesianDateToIso(typeof reqMeta?.today === 'string' ? reqMeta.today : null) ??
    new Date().toISOString().slice(0, 10);
  const provinceName =
    typeof reqMeta?.nasional === 'string' && reqMeta.nasional.trim()
      ? reqMeta.nasional.trim()
      : 'Banten';
  const levelLabel =
    typeof reqMeta?.level_harga_desc === 'string' && reqMeta.level_harga_desc.trim()
      ? reqMeta.level_harga_desc.trim()
      : PRICE_LEVEL_LABELS[levelHargaId];

  const rows: RawBapanasItem[] = Array.isArray(raw.data) ? raw.data : [];
  const items: MarketPriceItem[] = rows
    .filter((row) => row && row.id != null && typeof row.name === 'string' && row.name.trim())
    .map((row) => {
      const name = String(row.name).trim();
      const today = Math.round(toSafeNumber(row.today));
      const yesterday = Math.round(toSafeNumber(row.yesterday));
      const status: MarketPriceStatus =
        today <= 0
          ? 'unavailable'
          : yesterday <= 0
          ? 'newly_reported'
          : 'active';

      const gap = status === 'active' ? today - yesterday : 0;
      const gapPercentage =
        status === 'active' && yesterday > 0
          ? Number(((gap / yesterday) * 100).toFixed(2))
          : 0;
      const gapChange: MarketPriceItem['gapChange'] =
        status !== 'active' || gap === 0 ? 'no_change' : gap > 0 ? 'up' : 'down';

      const { canonicalKey, sectorGroup, internalCommodityId } = classifyCommodity(name);
      const bapanasId = Math.round(toSafeSignedNumber(row.id));

      return {
        levelHargaId,
        levelLabel,
        bapanasId,
        canonicalKey,
        name,
        sectorGroup,
        internalCommodityId,
        unit: normalizePriceUnit(row.satuan),
        today,
        yesterday,
        yesterdayDate: typeof row.yesterday_date === 'string' ? row.yesterday_date : null,
        gap,
        gapPercentage,
        gapChange,
        status,
        priceDate,
        sourceDateLabel,
        fetchedAt,
      };
    });

  return { items, sourceDateLabel, priceDate, provinceName };
}

export function createEmptySyncMeta(levelHargaId: PriceLevelId): MarketPriceLevelSyncMeta {
  return {
    levelHargaId,
    levelLabel: PRICE_LEVEL_LABELS[levelHargaId],
    sourceDateLabel: null,
    priceDate: null,
    lastSyncedAt: null,
    lastStatus: 'never',
    lastMessage: null,
  };
}

export function createEmptyMarketPricesPayload(
  source: MarketPricesPayload['source'] = 'snapshot'
): MarketPricesPayload {
  return {
    source,
    provinceName: 'Banten',
    levels: { 1: [], 2: [], 3: [] },
    syncMeta: {
      1: createEmptySyncMeta(1),
      2: createEmptySyncMeta(2),
      3: createEmptySyncMeta(3),
    },
  };
}

export interface PadiChainStage {
  canonicalKey: string;
  label: string;
  roleLabel: string;
  pricePerKg: number;
  pricePerTonMillion: number;
  multiplierVsGkp: number;
  status: MarketPriceStatus;
}

export function computePadiValueChain(produsenItems: MarketPriceItem[]): PadiChainStage[] {
  const specs: Array<{ key: string; label: string; roleLabel: string }> = [
    { key: 'gkp', label: 'GKP Tingkat Petani', roleLabel: 'Hulu Panen' },
    { key: 'gkg', label: 'GKG Tingkat Penggilingan', roleLabel: 'Gabah Kering' },
    { key: 'beras_medium', label: 'Beras Medium', roleLabel: 'Olahan RMU' },
    { key: 'beras_premium', label: 'Beras Premium', roleLabel: 'Produk Akhir' },
  ];

  const byKey = new Map(produsenItems.map((item) => [item.canonicalKey, item]));
  const gkpPrice = byKey.get('gkp')?.today ?? 0;

  return specs.map((spec) => {
    const found = byKey.get(spec.key);
    const price = found && found.status !== 'unavailable' ? found.today : 0;
    return {
      canonicalKey: spec.key,
      label: spec.label,
      roleLabel: spec.roleLabel,
      pricePerKg: price,
      pricePerTonMillion: price > 0 ? price / 1000 : 0,
      multiplierVsGkp: price > 0 && gkpPrice > 0 ? Number((price / gkpPrice).toFixed(2)) : 0,
      status: found?.status ?? 'unavailable',
    };
  });
}

export interface CrossLevelMarginRow {
  canonicalKey: string;
  displayName: string;
  unit: string;
  sectorGroup: MarketPriceSectorGroup;
  produsenPrice: number | null;
  grosirPrice: number | null;
  konsumenPrice: number | null;
  totalSpreadRp: number | null;
  totalSpreadPct: number | null;
}

const DISPLAY_LABELS: Record<string, string> = {
  beras_medium: 'Beras Medium',
  beras_premium: 'Beras Premium',
  bawang_merah: 'Bawang Merah',
  cabai_merah_keriting: 'Cabai Merah Keriting',
  cabai_merah_besar: 'Cabai Merah Besar',
  cabai_rawit_merah: 'Cabai Rawit Merah',
  jagung_pipilan: 'Jagung Pipilan Kering',
  kedelai_lokal: 'Kedelai Biji Kering (Lokal)',
  ayam_ras: 'Ayam Ras Pedaging',
  telur_ayam_ras: 'Telur Ayam Ras',
  sapi_daging: 'Daging Sapi / Sapi Hidup',
  gula_konsumsi: 'Gula Konsumsi',
};

export function computeCrossLevelMargins(
  levels: Record<PriceLevelId, MarketPriceItem[]>
): CrossLevelMarginRow[] {
  const keysToCompare = [
    'beras_medium',
    'beras_premium',
    'bawang_merah',
    'cabai_merah_keriting',
    'cabai_merah_besar',
    'cabai_rawit_merah',
    'telur_ayam_ras',
    'ayam_ras',
    'sapi_daging',
    'jagung_pipilan',
    'kedelai_lokal',
    'gula_konsumsi',
  ];

  const maps = new Map<PriceLevelId, Map<string, MarketPriceItem>>();
  for (const levelId of ALL_PRICE_LEVELS) {
    maps.set(
      levelId,
      new Map((levels[levelId] ?? []).map((item) => [item.canonicalKey, item]))
    );
  }

  const rows: CrossLevelMarginRow[] = [];
  for (const key of keysToCompare) {
    const p1 = maps.get(1)?.get(key);
    const p2 = maps.get(2)?.get(key);
    const p3 = maps.get(3)?.get(key);
    if (!p1 && !p2 && !p3) continue;

    const produsenPrice = p1 && p1.status !== 'unavailable' ? p1.today : null;
    const grosirPrice = p2 && p2.status !== 'unavailable' ? p2.today : null;
    const konsumenPrice = p3 && p3.status !== 'unavailable' ? p3.today : null;

    // Compare lowest available upstream stage to highest available downstream stage
    const base = produsenPrice ?? grosirPrice;
    const end = konsumenPrice ?? grosirPrice;
    const hasSpread = base !== null && end !== null && end !== base && (produsenPrice !== null && (grosirPrice !== null || konsumenPrice !== null) || (grosirPrice !== null && konsumenPrice !== null));

    rows.push({
      canonicalKey: key,
      displayName: DISPLAY_LABELS[key] ?? p1?.name ?? p2?.name ?? p3?.name ?? key,
      unit: p1?.unit ?? p2?.unit ?? p3?.unit ?? 'Rp/kg',
      sectorGroup: p1?.sectorGroup ?? p2?.sectorGroup ?? p3?.sectorGroup ?? 'pangan',
      produsenPrice,
      grosirPrice,
      konsumenPrice,
      totalSpreadRp: hasSpread && base !== null && end !== null ? end - base : null,
      totalSpreadPct:
        hasSpread && base !== null && end !== null && base > 0
          ? Number((((end - base) / base) * 100).toFixed(1))
          : null,
    });
  }

  return rows;
}
