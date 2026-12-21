export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS app_meta (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS sectors (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('active', 'upcoming')),
  phase_label TEXT NOT NULL,
  description TEXT NOT NULL,
  lead_agency TEXT NOT NULL,
  priority_regions JSONB NOT NULL DEFAULT '[]'::jsonb,
  planned_commodities JSONB NOT NULL DEFAULT '[]'::jsonb,
  target_outputs JSONB NOT NULL DEFAULT '[]'::jsonb,
  accent_bg TEXT NOT NULL,
  accent_text TEXT NOT NULL,
  icon_key TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS role_permissions (
  role TEXT PRIMARY KEY,
  permissions JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE TABLE IF NOT EXISTS users (
  email TEXT PRIMARY KEY,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  role_label TEXT NOT NULL,
  unit TEXT NOT NULL,
  allowed_sectors JSONB NOT NULL DEFAULT '[]'::jsonb,
  access_summary TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_email TEXT NOT NULL REFERENCES users(email) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sessions_user_email ON sessions(user_email);
CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);

CREATE TABLE IF NOT EXISTS portal_audit_logs (
  id TEXT PRIMARY KEY,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  actor TEXT NOT NULL,
  category TEXT NOT NULL,
  action TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS regions (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  type TEXT NOT NULL,
  center JSONB NOT NULL,
  population INTEGER NOT NULL,
  area_km2 DOUBLE PRECISION NOT NULL,
  top_commodities JSONB NOT NULL DEFAULT '[]'::jsonb,
  industrial_hub_name TEXT NOT NULL,
  strategic_note TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS commodities (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  unit TEXT NOT NULL,
  primary_processed TEXT NOT NULL,
  secondary_processed TEXT NOT NULL,
  processed_options JSONB NOT NULL DEFAULT '[]'::jsonb,
  value_chain JSONB NOT NULL DEFAULT '[]'::jsonb,
  base_price_per_ton_million DOUBLE PRECISION NOT NULL,
  processed_price_per_ton_million DOUBLE PRECISION NOT NULL,
  development_potential TEXT NOT NULL,
  potential_note TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS production_records (
  id TEXT PRIMARY KEY,
  year INTEGER NOT NULL,
  month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
  region_code TEXT NOT NULL,
  region_name TEXT NOT NULL,
  commodity_id TEXT NOT NULL,
  commodity_name TEXT NOT NULL,
  category TEXT NOT NULL,
  processed_product TEXT NOT NULL,
  raw_production_ton DOUBLE PRECISION NOT NULL,
  processed_volume_ton DOUBLE PRECISION NOT NULL,
  food_demand_ton DOUBLE PRECISION NOT NULL,
  processing_units INTEGER NOT NULL,
  economic_value_miliar DOUBLE PRECISION NOT NULL,
  hilirisasi_rate_pct DOUBLE PRECISION NOT NULL,
  development_potential TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_production_year_region ON production_records(year, region_code);
CREATE INDEX IF NOT EXISTS idx_production_commodity ON production_records(commodity_id);

CREATE TABLE IF NOT EXISTS processing_industries (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  region_code TEXT NOT NULL,
  region_name TEXT NOT NULL,
  commodity_id TEXT NOT NULL,
  commodity_name TEXT NOT NULL,
  processed_product TEXT NOT NULL,
  scale TEXT NOT NULL,
  annual_capacity_ton DOUBLE PRECISION NOT NULL,
  utilization_pct DOUBLE PRECISION NOT NULL,
  workforce INTEGER NOT NULL,
  status TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS cms_audit_logs (
  id TEXT PRIMARY KEY,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  module TEXT NOT NULL,
  action TEXT NOT NULL,
  summary TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS bapanas_price_snapshots (
  price_date DATE NOT NULL,
  level_harga_id SMALLINT NOT NULL CHECK (level_harga_id IN (1, 2, 3)),
  level_label TEXT NOT NULL,
  bapanas_id INTEGER NOT NULL,
  canonical_key TEXT NOT NULL,
  commodity_name TEXT NOT NULL,
  sector_group TEXT NOT NULL,
  internal_commodity_id TEXT,
  unit TEXT NOT NULL,
  price_today INTEGER NOT NULL,
  price_yesterday INTEGER NOT NULL,
  yesterday_date TEXT,
  gap INTEGER NOT NULL,
  gap_percentage DOUBLE PRECISION NOT NULL,
  gap_change TEXT NOT NULL,
  price_status TEXT NOT NULL,
  source_date_label TEXT NOT NULL,
  fetched_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (price_date, level_harga_id, bapanas_id)
);

CREATE INDEX IF NOT EXISTS idx_bapanas_level_date ON bapanas_price_snapshots(level_harga_id, price_date DESC);
CREATE INDEX IF NOT EXISTS idx_bapanas_canonical ON bapanas_price_snapshots(canonical_key, price_date DESC);

CREATE TABLE IF NOT EXISTS bapanas_sync_meta (
  level_harga_id SMALLINT PRIMARY KEY CHECK (level_harga_id IN (1, 2, 3)),
  level_label TEXT NOT NULL,
  source_date_label TEXT,
  price_date DATE,
  last_synced_at TIMESTAMPTZ,
  last_attempt_at TIMESTAMPTZ,
  last_status TEXT NOT NULL DEFAULT 'never',
  last_message TEXT
);
`;
