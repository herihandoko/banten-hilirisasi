import pg from 'pg';
import { BANTEN_SECTORS, type SectorMeta } from '../data/sectors.js';
import {
  ALL_PRODUCTION_RECORDS,
  COMMODITIES,
  PROCESSING_INDUSTRIES,
  REGIONS,
} from '../data/mockHilirisasiData.js';
import { DEMO_ACCOUNTS } from '../services/authStore.js';
import {
  ALL_ROLES,
  DEFAULT_ROLE_PERMISSIONS,
  normalizeRole,
  type PermissionKey,
  type RolePermissionMatrix,
  type UserRole,
} from '../services/rbac.js';
import type { CmsAuditEntry, CmsDataset } from '../services/cmsStore.js';
import type { PortalAuditEntry, PortalConfig } from '../services/portalStore.js';
import { hashPassword } from './password.js';
import { SCHEMA_SQL } from './schema.js';

const { Pool } = pg;

export interface SafeUserRecord {
  email: string;
  name: string;
  role: UserRole;
  roleLabel: string;
  unit: string;
  allowedSectors: string[];
  accessSummary: string;
}

export interface IncomingAccountPayload extends SafeUserRecord {
  password?: string;
}

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

let poolInstance: pg.Pool | null = null;

export function getPool(): pg.Pool {
  if (!poolInstance) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error('DATABASE_URL environment variable is not configured.');
    }
    poolInstance = new Pool({
      connectionString,
      max: 10,
      idleTimeoutMillis: 30_000,
    });
  }
  return poolInstance;
}

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function waitForDatabase(maxAttempts = 15, delayMs = 1500): Promise<void> {
  const pool = getPool();
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      await pool.query('SELECT 1');
      return;
    } catch (err) {
      if (attempt === maxAttempts) {
        throw err;
      }
      await sleep(delayMs);
    }
  }
}

export async function seedPortalData(client: pg.PoolClient, force = false): Promise<void> {
  if (force) {
    await client.query('DELETE FROM portal_audit_logs');
    await client.query('DELETE FROM sectors');
    await client.query('DELETE FROM role_permissions');
  }

  const sectorCount = await client.query<{ count: string }>('SELECT COUNT(*)::text AS count FROM sectors');
  if (Number(sectorCount.rows[0]?.count ?? 0) === 0) {
    for (let i = 0; i < BANTEN_SECTORS.length; i++) {
      const s = BANTEN_SECTORS[i];
      await client.query(
        `INSERT INTO sectors (
          id, name, short_name, status, phase_label, description, lead_agency,
          priority_regions, planned_commodities, target_outputs, accent_bg, accent_text, icon_key, sort_order
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9::jsonb,$10::jsonb,$11,$12,$13,$14)
        ON CONFLICT (id) DO NOTHING`,
        [
          s.id,
          s.name,
          s.shortName,
          s.status,
          s.phaseLabel,
          s.description,
          s.leadAgency,
          JSON.stringify(s.priorityRegions),
          JSON.stringify(s.plannedCommodities),
          JSON.stringify(s.targetOutputs),
          s.accentBg,
          s.accentText,
          s.iconKey ?? null,
          i,
        ]
      );
    }
  }

  const rpCount = await client.query<{ count: string }>('SELECT COUNT(*)::text AS count FROM role_permissions');
  if (Number(rpCount.rows[0]?.count ?? 0) === 0) {
    for (const role of ALL_ROLES) {
      await client.query(
        `INSERT INTO role_permissions (role, permissions) VALUES ($1, $2::jsonb)
         ON CONFLICT (role) DO NOTHING`,
        [role, JSON.stringify(DEFAULT_ROLE_PERMISSIONS[role])]
      );
    }
  }

  const userCount = await client.query<{ count: string }>('SELECT COUNT(*)::text AS count FROM users');
  if (force || Number(userCount.rows[0]?.count ?? 0) === 0) {
    for (const acc of DEMO_ACCOUNTS) {
      const email = acc.email.toLowerCase();
      const hashed = hashPassword(acc.password);
      await client.query(
        `INSERT INTO users (email, password_hash, name, role, role_label, unit, allowed_sectors, access_summary)
         VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8)
         ON CONFLICT (email) DO UPDATE SET
           name = EXCLUDED.name,
           role = EXCLUDED.role,
           role_label = EXCLUDED.role_label,
           unit = EXCLUDED.unit,
           allowed_sectors = EXCLUDED.allowed_sectors,
           access_summary = EXCLUDED.access_summary,
           password_hash = CASE WHEN $9 THEN EXCLUDED.password_hash ELSE users.password_hash END`,
        [
          email,
          hashed,
          acc.name,
          acc.role,
          acc.roleLabel,
          acc.unit,
          JSON.stringify(acc.allowedSectors),
          acc.accessSummary,
          force,
        ]
      );
    }
  }

  const auditCount = await client.query<{ count: string }>('SELECT COUNT(*)::text AS count FROM portal_audit_logs');
  if (Number(auditCount.rows[0]?.count ?? 0) === 0) {
    await client.query(
      `INSERT INTO portal_audit_logs (id, timestamp, actor, category, action)
       VALUES ($1, NOW(), $2, $3, $4)`,
      [
        `init-${Date.now()}`,
        'Sistem Portal',
        'Sistem',
        'Inisialisasi 6 sektor strategis, 4 peran RBAC, dan 4 akun awal pada PostgreSQL.',
      ]
    );
  }
}

export async function seedCmsData(client: pg.PoolClient, force = false): Promise<void> {
  if (force) {
    await client.query('DELETE FROM cms_audit_logs');
    await client.query('DELETE FROM processing_industries');
    await client.query('DELETE FROM production_records');
    await client.query('DELETE FROM commodities');
    await client.query('DELETE FROM regions');
  }

  const regCount = await client.query<{ count: string }>('SELECT COUNT(*)::text AS count FROM regions');
  if (Number(regCount.rows[0]?.count ?? 0) === 0) {
    for (const r of REGIONS) {
      await client.query(
        `INSERT INTO regions (
          code, name, short_name, type, center, population, area_km2,
          top_commodities, industrial_hub_name, strategic_note
        ) VALUES ($1,$2,$3,$4,$5::jsonb,$6,$7,$8::jsonb,$9,$10)
        ON CONFLICT (code) DO NOTHING`,
        [
          r.code,
          r.name,
          r.shortName,
          r.type,
          JSON.stringify(r.center),
          r.population,
          r.areaKm2,
          JSON.stringify(r.topCommodities),
          r.industrialHubName,
          r.strategicNote,
        ]
      );
    }
  }

  const commCount = await client.query<{ count: string }>('SELECT COUNT(*)::text AS count FROM commodities');
  if (Number(commCount.rows[0]?.count ?? 0) === 0) {
    for (const c of COMMODITIES) {
      await client.query(
        `INSERT INTO commodities (
          id, name, category, unit, primary_processed, secondary_processed,
          processed_options, value_chain, base_price_per_ton_million,
          processed_price_per_ton_million, development_potential, potential_note
        ) VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8::jsonb,$9,$10,$11,$12)
        ON CONFLICT (id) DO NOTHING`,
        [
          c.id,
          c.name,
          c.category,
          c.unit,
          c.primaryProcessed,
          c.secondaryProcessed,
          JSON.stringify(c.processedOptions),
          JSON.stringify(c.valueChain),
          c.basePricePerTonMillion,
          c.processedPricePerTonMillion,
          c.developmentPotential,
          c.potentialNote,
        ]
      );
    }
  }

  const prodCount = await client.query<{ count: string }>('SELECT COUNT(*)::text AS count FROM production_records');
  if (Number(prodCount.rows[0]?.count ?? 0) === 0) {
    const chunkSize = 150;
    for (let i = 0; i < ALL_PRODUCTION_RECORDS.length; i += chunkSize) {
      const chunk = ALL_PRODUCTION_RECORDS.slice(i, i + chunkSize);
      const values: unknown[] = [];
      const placeholders: string[] = [];
      chunk.forEach((p, idx) => {
        const base = idx * 16;
        placeholders.push(
          `($${base + 1},$${base + 2},$${base + 3},$${base + 4},$${base + 5},$${base + 6},$${base + 7},$${base + 8},$${base + 9},$${base + 10},$${base + 11},$${base + 12},$${base + 13},$${base + 14},$${base + 15},$${base + 16})`
        );
        values.push(
          p.id,
          p.year,
          p.month,
          p.regionCode,
          p.regionName,
          p.commodityId,
          p.commodityName,
          p.category,
          p.processedProduct,
          p.rawProductionTon,
          p.processedVolumeTon,
          p.foodDemandTon,
          p.processingUnits,
          p.economicValueMiliar,
          p.hilirisasiRatePct,
          p.developmentPotential
        );
      });
      await client.query(
        `INSERT INTO production_records (
          id, year, month, region_code, region_name, commodity_id, commodity_name,
          category, processed_product, raw_production_ton, processed_volume_ton,
          food_demand_ton, processing_units, economic_value_miliar, hilirisasi_rate_pct,
          development_potential
        ) VALUES ${placeholders.join(',')}
        ON CONFLICT (id) DO NOTHING`,
        values
      );
    }
  }

  const indCount = await client.query<{ count: string }>('SELECT COUNT(*)::text AS count FROM processing_industries');
  if (Number(indCount.rows[0]?.count ?? 0) === 0) {
    for (const ind of PROCESSING_INDUSTRIES) {
      await client.query(
        `INSERT INTO processing_industries (
          id, name, region_code, region_name, commodity_id, commodity_name,
          processed_product, scale, annual_capacity_ton, utilization_pct, workforce, status
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
        ON CONFLICT (id) DO NOTHING`,
        [
          ind.id,
          ind.name,
          ind.regionCode,
          ind.regionName,
          ind.commodityId,
          ind.commodityName,
          ind.processedProduct,
          ind.scale,
          ind.annualCapacityTon,
          ind.utilizationPct,
          ind.workforce,
          ind.status,
        ]
      );
    }
  }

  const auditCount = await client.query<{ count: string }>('SELECT COUNT(*)::text AS count FROM cms_audit_logs');
  if (Number(auditCount.rows[0]?.count ?? 0) === 0) {
    await client.query(
      `INSERT INTO cms_audit_logs (id, timestamp, module, action, summary)
       VALUES ($1, NOW(), $2, $3, $4)`,
      [
        `INIT-${Date.now()}`,
        'Sistem',
        'Reset',
        'Dataset awal Provinsi Banten dimuat ke PostgreSQL (8 Kab/Kota, 9 Komoditas).',
      ]
    );
  }

  await client.query(
    `INSERT INTO app_meta (key, value) VALUES ('cms_last_updated_at', $1::jsonb)
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
    [JSON.stringify(new Date().toISOString())]
  );
  await client.query(
    `INSERT INTO app_meta (key, value) VALUES ('cms_version', $1::jsonb)
     ON CONFLICT (key) DO NOTHING`,
    [JSON.stringify(1)]
  );
}

export async function initializeDatabase(): Promise<void> {
  await waitForDatabase();
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(SCHEMA_SQL);
    await seedPortalData(client, false);
    await seedCmsData(client, false);
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function fetchPortalConfigFromDb(includeUsers: boolean, includeAudit: boolean): Promise<{
  sectors: SectorMeta[];
  rolePermissions: RolePermissionMatrix;
  accounts: SafeUserRecord[];
  auditLogs: PortalAuditEntry[];
}> {
  const pool = getPool();

  const [sectorsRes, rpRes, usersRes, auditRes] = await Promise.all([
    pool.query('SELECT * FROM sectors ORDER BY sort_order ASC, name ASC'),
    pool.query('SELECT role, permissions FROM role_permissions'),
    includeUsers
      ? pool.query(
          'SELECT email, name, role, role_label, unit, allowed_sectors, access_summary FROM users ORDER BY created_at ASC, email ASC'
        )
      : Promise.resolve({ rows: [] as Record<string, unknown>[] }),
    includeAudit
      ? pool.query(
          'SELECT id, timestamp, actor, category, action FROM portal_audit_logs ORDER BY timestamp DESC LIMIT 60'
        )
      : Promise.resolve({ rows: [] as Record<string, unknown>[] }),
  ]);

  const sectors: SectorMeta[] = sectorsRes.rows.map((r) => ({
    id: r.id,
    name: r.name,
    shortName: r.short_name,
    status: r.status,
    phaseLabel: r.phase_label,
    description: r.description,
    leadAgency: r.lead_agency,
    priorityRegions: r.priority_regions ?? [],
    plannedCommodities: r.planned_commodities ?? [],
    targetOutputs: r.target_outputs ?? [],
    accentBg: r.accent_bg,
    accentText: r.accent_text,
    ...(r.icon_key ? { iconKey: r.icon_key } : {}),
  }));

  const rolePermissions: RolePermissionMatrix = {
    super_admin: [...DEFAULT_ROLE_PERMISSIONS.super_admin],
    kepala_opd: [...DEFAULT_ROLE_PERMISSIONS.kepala_opd],
    admin_cms: [...DEFAULT_ROLE_PERMISSIONS.admin_cms],
    viewer: [...DEFAULT_ROLE_PERMISSIONS.viewer],
  };

  for (const row of rpRes.rows) {
    const role = normalizeRole(row.role);
    const perms = Array.isArray(row.permissions) ? (row.permissions as PermissionKey[]) : [];
    rolePermissions[role] =
      role === 'super_admin'
        ? Array.from(new Set([...perms, 'portal:manage_rbac']))
        : perms;
  }

  const accounts: SafeUserRecord[] = usersRes.rows.map((u) => ({
    email: String(u.email),
    name: String(u.name),
    role: normalizeRole(String(u.role)),
    roleLabel: String(u.role_label),
    unit: String(u.unit),
    allowedSectors: Array.isArray(u.allowed_sectors) ? (u.allowed_sectors as string[]) : ['pangan'],
    accessSummary: String(u.access_summary),
  }));

  const auditLogs: PortalAuditEntry[] = auditRes.rows.map((l) => ({
    id: String(l.id),
    timestamp: new Date(String(l.timestamp)).toISOString(),
    actor: String(l.actor),
    category: l.category as PortalAuditEntry['category'],
    action: String(l.action),
  }));

  return { sectors, rolePermissions, accounts, auditLogs };
}

export async function savePortalConfigToDb(
  incoming: {
    sectors?: SectorMeta[];
    rolePermissions?: RolePermissionMatrix;
    accounts?: IncomingAccountPayload[];
    auditLogs?: PortalAuditEntry[];
  },
  options: {
    allowSectors: boolean;
    allowUsers: boolean;
    allowRbac: boolean;
    actorEmail?: string;
  }
): Promise<void> {
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    if (options.allowSectors && Array.isArray(incoming.sectors)) {
      const keepIds = incoming.sectors.map((s) => s.id);
      if (keepIds.length > 0) {
        await client.query('DELETE FROM sectors WHERE NOT (id = ANY($1::text[]))', [keepIds]);
      }
      for (let i = 0; i < incoming.sectors.length; i++) {
        const s = incoming.sectors[i];
        await client.query(
          `INSERT INTO sectors (
            id, name, short_name, status, phase_label, description, lead_agency,
            priority_regions, planned_commodities, target_outputs, accent_bg, accent_text, icon_key, sort_order
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9::jsonb,$10::jsonb,$11,$12,$13,$14)
          ON CONFLICT (id) DO UPDATE SET
            name = EXCLUDED.name,
            short_name = EXCLUDED.short_name,
            status = EXCLUDED.status,
            phase_label = EXCLUDED.phase_label,
            description = EXCLUDED.description,
            lead_agency = EXCLUDED.lead_agency,
            priority_regions = EXCLUDED.priority_regions,
            planned_commodities = EXCLUDED.planned_commodities,
            target_outputs = EXCLUDED.target_outputs,
            accent_bg = EXCLUDED.accent_bg,
            accent_text = EXCLUDED.accent_text,
            icon_key = EXCLUDED.icon_key,
            sort_order = EXCLUDED.sort_order`,
          [
            s.id,
            s.name,
            s.shortName,
            s.status,
            s.phaseLabel,
            s.description,
            s.leadAgency,
            JSON.stringify(s.priorityRegions ?? []),
            JSON.stringify(s.plannedCommodities ?? []),
            JSON.stringify(s.targetOutputs ?? []),
            s.accentBg,
            s.accentText,
            s.iconKey ?? null,
            i,
          ]
        );
      }
    }

    if (options.allowRbac && incoming.rolePermissions) {
      for (const role of ALL_ROLES) {
        const rawPerms = incoming.rolePermissions[role] ?? DEFAULT_ROLE_PERMISSIONS[role];
        const perms =
          role === 'super_admin'
            ? Array.from(new Set([...rawPerms, 'portal:manage_rbac']))
            : rawPerms;
        await client.query(
          `INSERT INTO role_permissions (role, permissions) VALUES ($1, $2::jsonb)
           ON CONFLICT (role) DO UPDATE SET permissions = EXCLUDED.permissions`,
          [role, JSON.stringify(perms)]
        );
      }
    }

    if (options.allowUsers && Array.isArray(incoming.accounts)) {
      const keepEmails = incoming.accounts
        .map((a) => String(a.email ?? '').trim().toLowerCase())
        .filter(Boolean);
      if (options.actorEmail && !keepEmails.includes(options.actorEmail.toLowerCase())) {
        keepEmails.push(options.actorEmail.toLowerCase());
      }
      if (keepEmails.length > 0) {
        await client.query('DELETE FROM users WHERE NOT (email = ANY($1::text[]))', [keepEmails]);
      }

      for (const acc of incoming.accounts) {
        const email = String(acc.email ?? '').trim().toLowerCase();
        if (!email || !email.includes('@')) {
          throw new ValidationError('Alamat email pengguna tidak valid.');
        }
        const role = normalizeRole(acc.role);
        const existing = await client.query<{ password_hash: string }>(
          'SELECT password_hash FROM users WHERE email = $1',
          [email]
        );
        const providedPassword = typeof acc.password === 'string' ? acc.password.trim() : '';
        if (existing.rows.length > 0) {
          if (providedPassword.length > 0) {
            await client.query(
              `UPDATE users SET name=$2, role=$3, role_label=$4, unit=$5,
               allowed_sectors=$6::jsonb, access_summary=$7, password_hash=$8 WHERE email=$1`,
              [
                email,
                acc.name,
                role,
                acc.roleLabel,
                acc.unit,
                JSON.stringify(acc.allowedSectors),
                acc.accessSummary,
                hashPassword(providedPassword),
              ]
            );
          } else {
            await client.query(
              `UPDATE users SET name=$2, role=$3, role_label=$4, unit=$5,
               allowed_sectors=$6::jsonb, access_summary=$7 WHERE email=$1`,
              [
                email,
                acc.name,
                role,
                acc.roleLabel,
                acc.unit,
                JSON.stringify(acc.allowedSectors),
                acc.accessSummary,
              ]
            );
          }
        } else {
          if (providedPassword.length < 4) {
            throw new ValidationError(
              `Kata sandi wajib diisi (minimal 4 karakter) untuk akun baru ${email}.`
            );
          }
          await client.query(
            `INSERT INTO users (email, password_hash, name, role, role_label, unit, allowed_sectors, access_summary)
             VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8)`,
            [
              email,
              hashPassword(providedPassword),
              acc.name,
              role,
              acc.roleLabel,
              acc.unit,
              JSON.stringify(acc.allowedSectors),
              acc.accessSummary,
            ]
          );
        }
      }
    }

    if (Array.isArray(incoming.auditLogs)) {
      for (const entry of incoming.auditLogs.slice(0, 60)) {
        await client.query(
          `INSERT INTO portal_audit_logs (id, timestamp, actor, category, action)
           VALUES ($1, $2::timestamptz, $3, $4, $5)
           ON CONFLICT (id) DO NOTHING`,
          [entry.id, entry.timestamp, entry.actor, entry.category, entry.action]
        );
      }
    }

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function fetchCmsDatasetFromDb(): Promise<CmsDataset> {
  const pool = getPool();
  const [metaRes, regRes, commRes, prodRes, indRes, auditRes] = await Promise.all([
    pool.query('SELECT key, value FROM app_meta WHERE key IN ($1, $2)', [
      'cms_version',
      'cms_last_updated_at',
    ]),
    pool.query('SELECT * FROM regions ORDER BY code ASC'),
    pool.query('SELECT * FROM commodities ORDER BY name ASC'),
    pool.query('SELECT * FROM production_records ORDER BY year DESC, month ASC, region_code ASC, commodity_id ASC'),
    pool.query('SELECT * FROM processing_industries ORDER BY name ASC'),
    pool.query('SELECT * FROM cms_audit_logs ORDER BY timestamp DESC LIMIT 60'),
  ]);

  let version = 1;
  let lastUpdatedAt = new Date().toISOString();
  for (const row of metaRes.rows) {
    if (row.key === 'cms_version' && typeof row.value === 'number') version = row.value;
    if (row.key === 'cms_last_updated_at' && typeof row.value === 'string') lastUpdatedAt = row.value;
  }

  return {
    version,
    lastUpdatedAt,
    regions: regRes.rows.map((r) => ({
      code: r.code,
      name: r.name,
      shortName: r.short_name,
      type: r.type,
      center: r.center,
      population: Number(r.population),
      areaKm2: Number(r.area_km2),
      topCommodities: r.top_commodities ?? [],
      industrialHubName: r.industrial_hub_name,
      strategicNote: r.strategic_note,
    })),
    commodities: commRes.rows.map((c) => ({
      id: c.id,
      name: c.name,
      category: c.category,
      unit: c.unit,
      primaryProcessed: c.primary_processed,
      secondaryProcessed: c.secondary_processed,
      processedOptions: c.processed_options ?? [],
      valueChain: c.value_chain ?? [],
      basePricePerTonMillion: Number(c.base_price_per_ton_million),
      processedPricePerTonMillion: Number(c.processed_price_per_ton_million),
      developmentPotential: c.development_potential,
      potentialNote: c.potential_note,
    })),
    productionRecords: prodRes.rows.map((p) => ({
      id: p.id,
      year: Number(p.year),
      month: Number(p.month),
      regionCode: p.region_code,
      regionName: p.region_name,
      commodityId: p.commodity_id,
      commodityName: p.commodity_name,
      category: p.category,
      processedProduct: p.processed_product,
      rawProductionTon: Number(p.raw_production_ton),
      processedVolumeTon: Number(p.processed_volume_ton),
      foodDemandTon: Number(p.food_demand_ton),
      processingUnits: Number(p.processing_units),
      economicValueMiliar: Number(p.economic_value_miliar),
      hilirisasiRatePct: Number(p.hilirisasi_rate_pct),
      developmentPotential: p.development_potential,
    })),
    industries: indRes.rows.map((i) => ({
      id: i.id,
      name: i.name,
      regionCode: i.region_code,
      regionName: i.region_name,
      commodityId: i.commodity_id,
      commodityName: i.commodity_name,
      processedProduct: i.processed_product,
      scale: i.scale,
      annualCapacityTon: Number(i.annual_capacity_ton),
      utilizationPct: Number(i.utilization_pct),
      workforce: Number(i.workforce),
      status: i.status,
    })),
    auditLog: auditRes.rows.map((a): CmsAuditEntry => ({
      id: String(a.id),
      timestamp: new Date(String(a.timestamp)).toISOString(),
      module: a.module,
      action: a.action,
      summary: String(a.summary),
    })),
  };
}

export async function saveCmsDatasetToDb(dataset: CmsDataset): Promise<void> {
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    await client.query('DELETE FROM processing_industries');
    await client.query('DELETE FROM production_records');
    await client.query('DELETE FROM commodities');
    await client.query('DELETE FROM regions');

    for (const r of dataset.regions) {
      await client.query(
        `INSERT INTO regions (
          code, name, short_name, type, center, population, area_km2,
          top_commodities, industrial_hub_name, strategic_note
        ) VALUES ($1,$2,$3,$4,$5::jsonb,$6,$7,$8::jsonb,$9,$10)`,
        [
          r.code,
          r.name,
          r.shortName,
          r.type,
          JSON.stringify(r.center),
          r.population,
          r.areaKm2,
          JSON.stringify(r.topCommodities ?? []),
          r.industrialHubName,
          r.strategicNote,
        ]
      );
    }

    for (const c of dataset.commodities) {
      await client.query(
        `INSERT INTO commodities (
          id, name, category, unit, primary_processed, secondary_processed,
          processed_options, value_chain, base_price_per_ton_million,
          processed_price_per_ton_million, development_potential, potential_note
        ) VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8::jsonb,$9,$10,$11,$12)`,
        [
          c.id,
          c.name,
          c.category,
          c.unit,
          c.primaryProcessed,
          c.secondaryProcessed,
          JSON.stringify(c.processedOptions ?? []),
          JSON.stringify(c.valueChain ?? []),
          c.basePricePerTonMillion,
          c.processedPricePerTonMillion,
          c.developmentPotential,
          c.potentialNote,
        ]
      );
    }

    const chunkSize = 150;
    for (let i = 0; i < dataset.productionRecords.length; i += chunkSize) {
      const chunk = dataset.productionRecords.slice(i, i + chunkSize);
      const values: unknown[] = [];
      const placeholders: string[] = [];
      chunk.forEach((p, idx) => {
        const base = idx * 16;
        placeholders.push(
          `($${base + 1},$${base + 2},$${base + 3},$${base + 4},$${base + 5},$${base + 6},$${base + 7},$${base + 8},$${base + 9},$${base + 10},$${base + 11},$${base + 12},$${base + 13},$${base + 14},$${base + 15},$${base + 16})`
        );
        values.push(
          p.id,
          p.year,
          p.month,
          p.regionCode,
          p.regionName,
          p.commodityId,
          p.commodityName,
          p.category,
          p.processedProduct,
          p.rawProductionTon,
          p.processedVolumeTon,
          p.foodDemandTon,
          p.processingUnits,
          p.economicValueMiliar,
          p.hilirisasiRatePct,
          p.developmentPotential
        );
      });
      await client.query(
        `INSERT INTO production_records (
          id, year, month, region_code, region_name, commodity_id, commodity_name,
          category, processed_product, raw_production_ton, processed_volume_ton,
          food_demand_ton, processing_units, economic_value_miliar, hilirisasi_rate_pct,
          development_potential
        ) VALUES ${placeholders.join(',')}`,
        values
      );
    }

    for (const ind of dataset.industries) {
      await client.query(
        `INSERT INTO processing_industries (
          id, name, region_code, region_name, commodity_id, commodity_name,
          processed_product, scale, annual_capacity_ton, utilization_pct, workforce, status
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
        [
          ind.id,
          ind.name,
          ind.regionCode,
          ind.regionName,
          ind.commodityId,
          ind.commodityName,
          ind.processedProduct,
          ind.scale,
          ind.annualCapacityTon,
          ind.utilizationPct,
          ind.workforce,
          ind.status,
        ]
      );
    }

    for (const log of (dataset.auditLog ?? []).slice(0, 60)) {
      await client.query(
        `INSERT INTO cms_audit_logs (id, timestamp, module, action, summary)
         VALUES ($1, $2::timestamptz, $3, $4, $5)
         ON CONFLICT (id) DO NOTHING`,
        [log.id, log.timestamp, log.module, log.action, log.summary]
      );
    }

    await client.query(
      `INSERT INTO app_meta (key, value) VALUES ('cms_last_updated_at', $1::jsonb)
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
      [JSON.stringify(new Date().toISOString())]
    );
    await client.query(
      `INSERT INTO app_meta (key, value) VALUES ('cms_version', $1::jsonb)
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
      [JSON.stringify((dataset.version ?? 1) + 1)]
    );

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export type { PortalConfig };
