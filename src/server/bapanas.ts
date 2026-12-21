import fs from 'node:fs';
import path from 'node:path';
import type pg from 'pg';
import { getPool } from './db.js';
import {
  createEmptySyncMeta,
  normalizeBapanasResponse,
} from '../services/bapanasNormalizer.js';
import {
  ALL_PRICE_LEVELS,
  PRICE_LEVEL_LABELS,
  type MarketPriceHistoryPoint,
  type MarketPriceItem,
  type MarketPriceLevelSyncMeta,
  type MarketPricesPayload,
  type PriceLevelId,
  type RawBapanasResponse,
} from '../types/marketPrices.js';

// Fixed allowlisted upstream URL & Banten province ID (never user-supplied).
const BAPANAS_BASE_URL =
  'https://api-panelhargav2.badanpangan.go.id/api/front/harga-pangan-informasi';
const BANTEN_PROVINCE_ID = 16;
const FETCH_TIMEOUT_MS = 10_000;
const AUTO_SYNC_INTERVAL_MS = 6 * 60 * 60 * 1000;
const MANUAL_SYNC_COOLDOWN_MS = 5 * 60 * 1000;

let lastManualSyncAt = 0;
let autoSyncTimer: NodeJS.Timeout | null = null;
let isSyncRunning = false;

function buildBapanasUrl(levelHargaId: PriceLevelId): string {
  const url = new URL(BAPANAS_BASE_URL);
  url.searchParams.set('province_id', String(BANTEN_PROVINCE_ID));
  url.searchParams.set('city_id', '');
  url.searchParams.set('level_harga_id', String(levelHargaId));
  return url.toString();
}

async function fetchLevelFromBapanas(levelHargaId: PriceLevelId): Promise<{
  items: MarketPriceItem[];
  sourceDateLabel: string;
  priceDate: string;
  provinceName: string;
}> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(buildBapanasUrl(levelHargaId), {
      method: 'GET',
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        Origin: 'https://panelharga.badanpangan.go.id',
        Referer: 'https://panelharga.badanpangan.go.id/',
        'User-Agent': 'PortalHilirisasiBanten/2.0',
      },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const json = (await res.json()) as RawBapanasResponse;
    if (!json || json.status !== 'success' || !Array.isArray(json.data)) {
      throw new Error('Format respons Bapanas tidak sesuai.');
    }
    const normalized = normalizeBapanasResponse(json, levelHargaId);
    if (normalized.items.length === 0) {
      throw new Error('Data komoditas kosong.');
    }
    return normalized;
  } finally {
    clearTimeout(timeout);
  }
}

async function saveLevelSnapshotToDb(
  client: pg.PoolClient,
  levelHargaId: PriceLevelId,
  items: MarketPriceItem[],
  sourceDateLabel: string,
  priceDate: string,
  status: 'success' | 'snapshot'
): Promise<void> {
  for (const item of items) {
    await client.query(
      `INSERT INTO bapanas_price_snapshots (
        price_date, level_harga_id, level_label, bapanas_id, canonical_key,
        commodity_name, sector_group, internal_commodity_id, unit,
        price_today, price_yesterday, yesterday_date, gap, gap_percentage,
        gap_change, price_status, source_date_label, fetched_at
      ) VALUES (
        $1::date,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,NOW()
      )
      ON CONFLICT (price_date, level_harga_id, bapanas_id) DO UPDATE SET
        level_label = EXCLUDED.level_label,
        canonical_key = EXCLUDED.canonical_key,
        commodity_name = EXCLUDED.commodity_name,
        sector_group = EXCLUDED.sector_group,
        internal_commodity_id = EXCLUDED.internal_commodity_id,
        unit = EXCLUDED.unit,
        price_today = EXCLUDED.price_today,
        price_yesterday = EXCLUDED.price_yesterday,
        yesterday_date = EXCLUDED.yesterday_date,
        gap = EXCLUDED.gap,
        gap_percentage = EXCLUDED.gap_percentage,
        gap_change = EXCLUDED.gap_change,
        price_status = EXCLUDED.price_status,
        source_date_label = EXCLUDED.source_date_label,
        fetched_at = NOW()`,
      [
        priceDate,
        levelHargaId,
        item.levelLabel,
        item.bapanasId,
        item.canonicalKey,
        item.name,
        item.sectorGroup,
        item.internalCommodityId,
        item.unit,
        item.today,
        item.yesterday,
        item.yesterdayDate,
        item.gap,
        item.gapPercentage,
        item.gapChange,
        item.status,
        sourceDateLabel,
      ]
    );
  }

  await client.query(
    `INSERT INTO bapanas_sync_meta (
      level_harga_id, level_label, source_date_label, price_date,
      last_synced_at, last_attempt_at, last_status, last_message
    ) VALUES ($1, $2, $3, $4::date, NOW(), NOW(), $5, $6)
    ON CONFLICT (level_harga_id) DO UPDATE SET
      level_label = EXCLUDED.level_label,
      source_date_label = EXCLUDED.source_date_label,
      price_date = EXCLUDED.price_date,
      last_synced_at = NOW(),
      last_attempt_at = NOW(),
      last_status = EXCLUDED.last_status,
      last_message = EXCLUDED.last_message`,
    [
      levelHargaId,
      PRICE_LEVEL_LABELS[levelHargaId],
      sourceDateLabel,
      priceDate,
      status,
      status === 'success'
        ? `Berhasil menyinkronkan ${items.length} komoditas dari Bapanas.`
        : `Snapshot lokal (${items.length} komoditas) dimuat sebagai cadangan awal.`,
    ]
  );
}

async function recordSyncFailure(
  levelHargaId: PriceLevelId,
  message: string
): Promise<void> {
  const pool = getPool();
  await pool.query(
    `INSERT INTO bapanas_sync_meta (
      level_harga_id, level_label, last_attempt_at, last_status, last_message
    ) VALUES ($1, $2, NOW(), 'fallback', $3)
    ON CONFLICT (level_harga_id) DO UPDATE SET
      last_attempt_at = NOW(),
      last_status = CASE WHEN bapanas_sync_meta.last_synced_at IS NOT NULL THEN 'fallback' ELSE 'error' END,
      last_message = EXCLUDED.last_message`,
    [levelHargaId, PRICE_LEVEL_LABELS[levelHargaId], message]
  );
}

function loadBundledSnapshotFile(): RawBapanasResponse | null {
  const candidates = [
    path.resolve(process.cwd(), 'dist', 'assets', 'aistudio', 'harga-pangan-banten_03c007ab.json'),
    path.resolve(process.cwd(), 'public', 'assets', 'aistudio', 'harga-pangan-banten_03c007ab.json'),
  ];
  for (const filePath of candidates) {
    try {
      if (fs.existsSync(filePath)) {
        const raw = fs.readFileSync(filePath, 'utf8');
        return JSON.parse(raw) as RawBapanasResponse;
      }
    } catch {
      // try next candidate
    }
  }
  return null;
}

export async function seedFallbackBapanasSnapshotIfEmpty(): Promise<void> {
  const pool = getPool();
  const countRes = await pool.query<{ count: string }>(
    'SELECT COUNT(*)::text AS count FROM bapanas_price_snapshots WHERE level_harga_id = 1'
  );
  if (Number(countRes.rows[0]?.count ?? 0) > 0) return;

  const raw = loadBundledSnapshotFile();
  if (!raw) return;

  const normalized = normalizeBapanasResponse(raw, 1);
  if (normalized.items.length === 0) return;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await saveLevelSnapshotToDb(
      client,
      1,
      normalized.items,
      normalized.sourceDateLabel,
      normalized.priceDate,
      'snapshot'
    );
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Failed to seed fallback Bapanas snapshot:', err);
  } finally {
    client.release();
  }
}

export function getManualSyncCooldownRemainingSeconds(): number {
  const elapsed = Date.now() - lastManualSyncAt;
  if (elapsed >= MANUAL_SYNC_COOLDOWN_MS) return 0;
  return Math.ceil((MANUAL_SYNC_COOLDOWN_MS - elapsed) / 1000);
}

export async function syncAllBapanasLevels(options?: {
  manual?: boolean;
}): Promise<{
  succeededLevels: PriceLevelId[];
  failedLevels: Array<{ levelHargaId: PriceLevelId; reason: string }>;
}> {
  if (isSyncRunning) {
    return { succeededLevels: [], failedLevels: [] };
  }
  isSyncRunning = true;
  if (options?.manual) {
    lastManualSyncAt = Date.now();
  }

  const succeededLevels: PriceLevelId[] = [];
  const failedLevels: Array<{ levelHargaId: PriceLevelId; reason: string }> = [];

  try {
    const settled = await Promise.allSettled(
      ALL_PRICE_LEVELS.map(async (levelId) => ({
        levelId,
        result: await fetchLevelFromBapanas(levelId),
      }))
    );

    const pool = getPool();
    for (let i = 0; i < settled.length; i++) {
      const outcome = settled[i];
      const levelId = ALL_PRICE_LEVELS[i];
      if (outcome.status === 'fulfilled') {
        const { items, sourceDateLabel, priceDate } = outcome.value.result;
        const client = await pool.connect();
        try {
          await client.query('BEGIN');
          await saveLevelSnapshotToDb(client, levelId, items, sourceDateLabel, priceDate, 'success');
          await client.query('COMMIT');
          succeededLevels.push(levelId);
        } catch (dbErr) {
          await client.query('ROLLBACK');
          const msg = 'Gagal menyimpan hasil sinkronisasi ke database.';
          failedLevels.push({ levelHargaId: levelId, reason: msg });
          console.error(`DB save error for Bapanas level ${levelId}:`, dbErr);
        } finally {
          client.release();
        }
      } else {
        const reason = 'Server Bapanas tidak dapat dijangkau saat ini (menampilkan cache terakhir).';
        failedLevels.push({ levelHargaId: levelId, reason });
        await recordSyncFailure(levelId, reason).catch(() => {});
      }
    }
  } finally {
    isSyncRunning = false;
  }

  return { succeededLevels, failedLevels };
}

export async function fetchMarketPricesFromDb(): Promise<MarketPricesPayload> {
  const pool = getPool();

  const [metaRes, rowsRes] = await Promise.all([
    pool.query(
      `SELECT level_harga_id, level_label, source_date_label, price_date::text AS price_date,
              last_synced_at, last_status, last_message
       FROM bapanas_sync_meta
       ORDER BY level_harga_id ASC`
    ),
    pool.query(
      `WITH latest_dates AS (
         SELECT level_harga_id, MAX(price_date) AS max_date
         FROM bapanas_price_snapshots
         GROUP BY level_harga_id
       )
       SELECT s.price_date::text AS price_date, s.level_harga_id, s.level_label, s.bapanas_id,
              s.canonical_key, s.commodity_name, s.sector_group, s.internal_commodity_id,
              s.unit, s.price_today, s.price_yesterday, s.yesterday_date, s.gap,
              s.gap_percentage, s.gap_change, s.price_status, s.source_date_label, s.fetched_at
       FROM bapanas_price_snapshots s
       JOIN latest_dates ld
         ON ld.level_harga_id = s.level_harga_id AND ld.max_date = s.price_date
       ORDER BY s.level_harga_id ASC, s.bapanas_id ASC`
    ),
  ]);

  const levels: Record<PriceLevelId, MarketPriceItem[]> = { 1: [], 2: [], 3: [] };
  const syncMeta: Record<PriceLevelId, MarketPriceLevelSyncMeta> = {
    1: createEmptySyncMeta(1),
    2: createEmptySyncMeta(2),
    3: createEmptySyncMeta(3),
  };

  for (const row of metaRes.rows) {
    const levelId = Number(row.level_harga_id) as PriceLevelId;
    if (levelId === 1 || levelId === 2 || levelId === 3) {
      syncMeta[levelId] = {
        levelHargaId: levelId,
        levelLabel: String(row.level_label ?? PRICE_LEVEL_LABELS[levelId]),
        sourceDateLabel: row.source_date_label ? String(row.source_date_label) : null,
        priceDate: row.price_date ? String(row.price_date) : null,
        lastSyncedAt: row.last_synced_at ? new Date(String(row.last_synced_at)).toISOString() : null,
        lastStatus: (row.last_status as MarketPriceLevelSyncMeta['lastStatus']) ?? 'never',
        lastMessage: row.last_message ? String(row.last_message) : null,
      };
    }
  }

  for (const r of rowsRes.rows) {
    const levelId = Number(r.level_harga_id) as PriceLevelId;
    if (levelId !== 1 && levelId !== 2 && levelId !== 3) continue;
    levels[levelId].push({
      levelHargaId: levelId,
      levelLabel: String(r.level_label),
      bapanasId: Number(r.bapanas_id),
      canonicalKey: String(r.canonical_key),
      name: String(r.commodity_name),
      sectorGroup: r.sector_group as MarketPriceItem['sectorGroup'],
      internalCommodityId: r.internal_commodity_id ? String(r.internal_commodity_id) : null,
      unit: String(r.unit),
      today: Number(r.price_today),
      yesterday: Number(r.price_yesterday),
      yesterdayDate: r.yesterday_date ? String(r.yesterday_date) : null,
      gap: Number(r.gap),
      gapPercentage: Number(r.gap_percentage),
      gapChange: r.gap_change as MarketPriceItem['gapChange'],
      status: r.price_status as MarketPriceItem['status'],
      priceDate: String(r.price_date),
      sourceDateLabel: String(r.source_date_label),
      fetchedAt: new Date(String(r.fetched_at)).toISOString(),
    });
  }

  return {
    source: 'postgres',
    provinceName: 'Banten',
    levels,
    syncMeta,
  };
}

export async function fetchMarketPriceHistoryFromDb(
  canonicalKey: string,
  days = 30
): Promise<MarketPriceHistoryPoint[]> {
  const safeDays = Math.min(Math.max(Math.round(days), 1), 180);
  const safeKey = canonicalKey.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
  if (!safeKey) return [];

  const pool = getPool();
  const res = await pool.query(
    `SELECT price_date::text AS price_date, level_harga_id, price_today
     FROM bapanas_price_snapshots
     WHERE canonical_key = $1
       AND price_today > 0
       AND price_date >= (CURRENT_DATE - ($2::int * INTERVAL '1 day'))::date
     ORDER BY price_date ASC, level_harga_id ASC`,
    [safeKey, safeDays]
  );

  return res.rows.map((r) => ({
    priceDate: String(r.price_date),
    levelHargaId: Number(r.level_harga_id) as PriceLevelId,
    today: Number(r.price_today),
  }));
}

export function startBapanasAutoSync(): void {
  if (autoSyncTimer) return;

  // Non-blocking initial sync (plus fallback snapshot seed if DB empty)
  void (async () => {
    try {
      await seedFallbackBapanasSnapshotIfEmpty();
      const pool = getPool();
      const freshRes = await pool.query<{ fresh_count: string }>(
        `SELECT COUNT(*)::text AS fresh_count
         FROM bapanas_sync_meta
         WHERE last_status = 'success'
           AND last_synced_at > NOW() - INTERVAL '6 hours'`
      );
      if (Number(freshRes.rows[0]?.fresh_count ?? 0) < 3) {
        const res = await syncAllBapanasLevels();
        console.log(
          `Bapanas initial sync: ok=[${res.succeededLevels.join(',')}] failed=${res.failedLevels.length}`
        );
      }
    } catch (err) {
      console.error('Bapanas initial auto-sync skipped:', err);
    }
  })();

  autoSyncTimer = setInterval(() => {
    void syncAllBapanasLevels().catch((err) => {
      console.error('Bapanas scheduled sync error:', err);
    });
  }, AUTO_SYNC_INTERVAL_MS);
  autoSyncTimer.unref();
}
