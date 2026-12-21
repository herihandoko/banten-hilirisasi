import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  fetchCmsDatasetFromDb,
  fetchPortalConfigFromDb,
  getPool,
  initializeDatabase,
  saveCmsDatasetToDb,
  savePortalConfigToDb,
  seedCmsData,
  seedPortalData,
  ValidationError,
  type SafeUserRecord,
} from './src/server/db.js';
import {
  generateSessionToken,
  hashSessionToken,
  verifyPassword,
} from './src/server/password.js';
import {
  fetchMarketPriceHistoryFromDb,
  fetchMarketPricesFromDb,
  getManualSyncCooldownRemainingSeconds,
  startBapanasAutoSync,
  syncAllBapanasLevels,
} from './src/server/bapanas.js';
import {
  hasPermission,
  normalizeRole,
  type RolePermissionMatrix,
} from './src/services/rbac.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT ?? 3000);
const IS_PROD = process.env.NODE_ENV === 'production';
const SESSION_TTL_HOURS = 12;
const LOGIN_WINDOW_MS = 5 * 60 * 1000;
const LOGIN_MAX_ATTEMPTS = 20;
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function checkLoginRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || entry.resetAt <= now) {
    loginAttempts.set(ip, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
    return true;
  }
  if (entry.count >= LOGIN_MAX_ATTEMPTS) {
    return false;
  }
  entry.count += 1;
  return true;
}

interface AuthenticatedRequest extends Request {
  authUser?: SafeUserRecord;
  rolePermissions?: RolePermissionMatrix;
  tokenHash?: string;
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '12mb' }));

// Security headers for production API + SPA
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token.length > 0 ? token : null;
}

async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({ error: 'Sesi tidak ditemukan. Silakan masuk kembali.' });
      return;
    }

    const tokenHash = hashSessionToken(token);
    const pool = getPool();
    const sessionRes = await pool.query(
      `SELECT u.email, u.name, u.role, u.role_label, u.unit, u.allowed_sectors, u.access_summary, s.expires_at
       FROM sessions s
       JOIN users u ON u.email = s.user_email
       WHERE s.token_hash = $1 AND s.expires_at > NOW()`,
      [tokenHash]
    );

    if (sessionRes.rows.length === 0) {
      res.status(401).json({ error: 'Sesi telah berakhir atau tidak valid.' });
      return;
    }

    const row = sessionRes.rows[0];
    const role = normalizeRole(String(row.role));
    const portalMeta = await fetchPortalConfigFromDb(false, false);

    req.authUser = {
      email: String(row.email),
      name: String(row.name),
      role,
      roleLabel: String(row.role_label),
      unit: String(row.unit),
      allowedSectors: Array.isArray(row.allowed_sectors) ? row.allowed_sectors : ['pangan'],
      accessSummary: String(row.access_summary),
    };
    req.rolePermissions = portalMeta.rolePermissions;
    req.tokenHash = tokenHash;
    next();
  } catch (err) {
    console.error('Auth middleware error:', err);
    res.status(500).json({ error: 'Terjadi kesalahan saat memverifikasi sesi.' });
  }
}

// Health check (tells client whether PostgreSQL API backend is active)
app.get('/api/health', async (_req, res) => {
  try {
    if (!process.env.DATABASE_URL) {
      res.json({ ok: true, mode: 'local' });
      return;
    }
    await getPool().query('SELECT 1');
    res.json({ ok: true, mode: 'postgres' });
  } catch (err) {
    console.error('Health check DB error:', err);
    res.status(503).json({ ok: false, mode: 'postgres', error: 'Database tidak dapat dijangkau.' });
  }
});

// Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const clientIp = req.ip || 'unknown';
    if (!checkLoginRateLimit(clientIp)) {
      res.status(429).json({
        error: 'Terlalu banyak percobaan masuk. Silakan coba lagi dalam beberapa menit.',
      });
      return;
    }

    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    if (!email || !password) {
      res.status(400).json({ error: 'Email dan kata sandi wajib diisi.' });
      return;
    }

    const pool = getPool();
    const userRes = await pool.query(
      `SELECT email, password_hash, name, role, role_label, unit, allowed_sectors, access_summary
       FROM users WHERE email = $1`,
      [email]
    );

    if (userRes.rows.length === 0) {
      res.status(401).json({ error: 'Email atau kata sandi tidak sesuai.' });
      return;
    }

    const u = userRes.rows[0];
    if (!verifyPassword(password, String(u.password_hash))) {
      res.status(401).json({ error: 'Email atau kata sandi tidak sesuai.' });
      return;
    }

    const token = generateSessionToken();
    const tokenHash = hashSessionToken(token);
    const expiresAt = new Date(Date.now() + SESSION_TTL_HOURS * 60 * 60 * 1000);

    await pool.query(
      'INSERT INTO sessions (token_hash, user_email, expires_at) VALUES ($1, $2, $3::timestamptz)',
      [tokenHash, String(u.email), expiresAt.toISOString()]
    );

    // Opportunistic cleanup of expired sessions
    await pool.query('DELETE FROM sessions WHERE expires_at <= NOW()');

    const role = normalizeRole(String(u.role));
    res.json({
      token,
      user: {
        email: String(u.email),
        name: String(u.name),
        role,
        roleLabel: String(u.role_label),
        unit: String(u.unit),
        allowedSectors: Array.isArray(u.allowed_sectors) ? u.allowed_sectors : ['pangan'],
        accessSummary: String(u.access_summary),
        loggedInAt: new Date().toISOString(),
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Gagal memproses login di server.' });
  }
});

// Logout
app.post('/api/auth/logout', async (req, res) => {
  try {
    const token = extractBearerToken(req);
    if (token) {
      await getPool().query('DELETE FROM sessions WHERE token_hash = $1', [
        hashSessionToken(token),
      ]);
    }
    res.json({ ok: true });
  } catch (err) {
    console.error('Logout error:', err);
    res.status(500).json({ error: 'Gagal keluar dari sesi.' });
  }
});

// Current authenticated user
app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({
    user: {
      ...req.authUser,
      loggedInAt: new Date().toISOString(),
    },
    rolePermissions: req.rolePermissions,
  });
});

// Portal config read (filtered by RBAC permissions; never returns password hashes)
app.get('/api/portal', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const role = req.authUser!.role;
    const matrix = req.rolePermissions!;
    const includeUsers =
      hasPermission(role, 'portal:manage_users', matrix) ||
      hasPermission(role, 'portal:manage_rbac', matrix);
    const includeAudit = hasPermission(role, 'audit:view', matrix);

    const data = await fetchPortalConfigFromDb(includeUsers, includeAudit);
    res.json(data);
  } catch (err) {
    console.error('GET /api/portal error:', err);
    res.status(500).json({ error: 'Gagal memuat konfigurasi portal.' });
  }
});

// Portal config write (server-side RBAC enforcement)
app.put('/api/portal', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const role = req.authUser!.role;
    const matrix = req.rolePermissions!;
    const allowSectors = hasPermission(role, 'portal:manage_sectors', matrix);
    const allowUsers = hasPermission(role, 'portal:manage_users', matrix);
    const allowRbac = hasPermission(role, 'portal:manage_rbac', matrix);

    if (!allowSectors && !allowUsers && !allowRbac) {
      res.status(403).json({ error: 'Anda tidak memiliki izin untuk mengubah konfigurasi portal.' });
      return;
    }

    await savePortalConfigToDb(req.body ?? {}, {
      allowSectors,
      allowUsers,
      allowRbac,
      actorEmail: req.authUser!.email,
    });

    const refreshed = await fetchPortalConfigFromDb(
      allowUsers || allowRbac,
      hasPermission(role, 'audit:view', matrix)
    );
    res.json(refreshed);
  } catch (err) {
    console.error('PUT /api/portal error:', err);
    if (err instanceof ValidationError) {
      res.status(400).json({ error: err.message });
      return;
    }
    res.status(500).json({ error: 'Gagal menyimpan konfigurasi portal ke database.' });
  }
});

// Reset Portal config
app.post('/api/portal/reset', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const role = req.authUser!.role;
    const matrix = req.rolePermissions!;
    if (!hasPermission(role, 'portal:manage_rbac', matrix)) {
      res.status(403).json({ error: 'Hanya Super Admin yang dapat mereset konfigurasi portal.' });
      return;
    }
    const client = await getPool().connect();
    try {
      await client.query('BEGIN');
      await seedPortalData(client, true);
      await client.query('COMMIT');
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
    const refreshed = await fetchPortalConfigFromDb(true, true);
    res.json(refreshed);
  } catch (err) {
    console.error('POST /api/portal/reset error:', err);
    res.status(500).json({ error: 'Gagal mereset konfigurasi portal.' });
  }
});

// CMS dataset read
app.get('/api/cms', requireAuth, async (_req, res) => {
  try {
    const dataset = await fetchCmsDatasetFromDb();
    res.json(dataset);
  } catch (err) {
    console.error('GET /api/cms error:', err);
    res.status(500).json({ error: 'Gagal memuat dataset CMS.' });
  }
});

// CMS dataset write (server-side RBAC enforcement)
app.put('/api/cms', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const role = req.authUser!.role;
    const matrix = req.rolePermissions!;
    const canWrite =
      hasPermission(role, 'cms:create', matrix) ||
      hasPermission(role, 'cms:edit', matrix) ||
      hasPermission(role, 'cms:delete', matrix);

    if (!canWrite) {
      res.status(403).json({ error: 'Peran Anda tidak memiliki izin untuk mengubah data CMS.' });
      return;
    }

    const body = req.body;
    if (
      !body ||
      !Array.isArray(body.regions) ||
      !Array.isArray(body.commodities) ||
      !Array.isArray(body.productionRecords) ||
      !Array.isArray(body.industries)
    ) {
      res.status(400).json({ error: 'Format dataset CMS tidak valid.' });
      return;
    }

    await saveCmsDatasetToDb(body);
    const refreshed = await fetchCmsDatasetFromDb();
    res.json(refreshed);
  } catch (err) {
    console.error('PUT /api/cms error:', err);
    res.status(500).json({ error: 'Gagal menyimpan dataset CMS ke database.' });
  }
});

// CMS dataset reset
app.post('/api/cms/reset', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const role = req.authUser!.role;
    const matrix = req.rolePermissions!;
    if (!hasPermission(role, 'cms:delete', matrix)) {
      res.status(403).json({ error: 'Peran Anda tidak memiliki izin untuk mereset data CMS.' });
      return;
    }

    const client = await getPool().connect();
    try {
      await client.query('BEGIN');
      await seedCmsData(client, true);
      await client.query('COMMIT');
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
    const refreshed = await fetchCmsDatasetFromDb();
    res.json(refreshed);
  } catch (err) {
    console.error('POST /api/cms/reset error:', err);
    res.status(500).json({ error: 'Gagal mereset data CMS.' });
  }
});

// Market Prices (Bapanas 3-level cache from PostgreSQL)
app.get('/api/market-prices', requireAuth, async (_req, res) => {
  try {
    const payload = await fetchMarketPricesFromDb();
    res.json(payload);
  } catch (err) {
    console.error('GET /api/market-prices error:', err);
    res.status(500).json({ error: 'Gagal memuat data harga pangan dari database.' });
  }
});

app.get('/api/market-prices/history', requireAuth, async (req, res) => {
  try {
    const key = typeof req.query.canonicalKey === 'string' ? req.query.canonicalKey : '';
    const daysRaw = Number(req.query.days ?? 30);
    const history = await fetchMarketPriceHistoryFromDb(
      key,
      Number.isFinite(daysRaw) ? daysRaw : 30
    );
    res.json({ canonicalKey: key, history });
  } catch (err) {
    console.error('GET /api/market-prices/history error:', err);
    res.status(500).json({ error: 'Gagal memuat riwayat harga pangan.' });
  }
});

app.post('/api/market-prices/sync', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const role = req.authUser!.role;
    const matrix = req.rolePermissions!;
    const canSync =
      hasPermission(role, 'cms:edit', matrix) ||
      hasPermission(role, 'portal:manage_rbac', matrix);
    if (!canSync) {
      res.status(403).json({
        error: 'Peran Anda tidak memiliki izin untuk menyinkronkan harga Bapanas.',
      });
      return;
    }

    const waitSec = getManualSyncCooldownRemainingSeconds();
    if (waitSec > 0) {
      res.status(429).json({
        error: `Sinkronisasi baru saja dilakukan. Coba lagi dalam ${waitSec} detik.`,
      });
      return;
    }

    const syncResult = await syncAllBapanasLevels({ manual: true });
    const payload = await fetchMarketPricesFromDb();
    res.json({
      ...payload,
      syncResult,
    });
  } catch (err) {
    console.error('POST /api/market-prices/sync error:', err);
    res.status(500).json({ error: 'Gagal menyinkronkan harga pangan Bapanas.' });
  }
});

async function startServer() {
  if (process.env.DATABASE_URL) {
    console.log('Connecting to PostgreSQL and running migrations/seed...');
    await initializeDatabase();
    console.log('PostgreSQL ready.');
    startBapanasAutoSync();
  } else {
    console.log('DATABASE_URL not set; API running in local fallback detection mode.');
  }

  if (IS_PROD) {
    const distCandidates = [
      path.resolve(process.cwd(), 'dist'),
      path.resolve(__dirname, 'dist'),
      path.resolve(__dirname, '..', 'dist'),
    ];
    const distDir = distCandidates.find((dir) => fs.existsSync(dir));
    if (distDir) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Hilirisasi Banten server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
