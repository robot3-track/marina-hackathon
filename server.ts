import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import { createServer as createViteServer } from 'vite';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

type CertificateTier = 'participant' | 'top10' | 'first_place';

interface CertificateRecord {
  id: string;
  name: string;
  email: string;
  tier: CertificateTier;
  projectTitle: string;
  teamName: string;
  issuedDate: string;
  claimedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

interface AuthConfig {
  salt: string;
  hash: string;
  createdAt: string;
}

const app = express();
const PORT = 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const CERT_FILE = path.join(DATA_DIR, 'certificates.json');
const AUTH_FILE = path.join(DATA_DIR, 'hackathon-auth.json');
const FINANCES_FILE = path.join(DATA_DIR, 'finances.json');
const PARTNERS_FILE = path.join(DATA_DIR, 'partners.json');

const DEVPOST_API_URL = 'https://devpost.com/api/hackathons?search=Marina+Winter+STEM';
const DEVPOST_CACHE_TTL_MS = 60 * 1000;

interface HackathonPartner {
  id: string;
  name: string;
  role: string;
  url: string;
  logoUrl?: string;
}

const DEFAULT_PARTNERS: HackathonPartner[] = [
  {
    id: 'partner-hackclub-marina',
    name: 'Hack Club Marina',
    role: 'Host Chapter',
    url: 'https://www.instagram.com/hackclub.marina',
    logoUrl: '/hackclub-marina-logo.png',
  },
  {
    id: 'partner-cognita-solutions',
    name: 'Cognita Solutions',
    role: 'Partner',
    url: 'https://marina-stem-winter-2027.devpost.com/',
    logoUrl: '/cognita-solutions-logo.svg',
  },
  {
    id: 'partner-hbhs-build-club',
    name: 'HBHS Build Club',
    role: 'Partner Club',
    url: 'https://hbhsbuildclub.com',
    logoUrl: '/hbhs-build-club-logo.svg',
  },
  {
    id: 'partner-hack-foundation',
    name: 'Hack Club Bank (HCB)',
    role: 'Fiscal Sponsor',
    url: 'https://hcb.hackclub.com/donations/start/hackclub-marina-chapter',
    logoUrl: '/hcb-dark.svg',
  },
  {
    id: 'partner-devpost',
    name: 'Devpost',
    role: 'Submission Platform',
    url: 'https://marina-stem-winter-2027.devpost.com/',
    logoUrl: '/devpost.svg',
  },
];

let devpostCache: { fetchedAt: number; payload: Record<string, unknown> } | null = null;

function stripHtmlTags(input: unknown): string {
  if (typeof input !== 'string') return '';
  return input.replace(/<[^>]*>/g, '').trim();
}

function readPartners(): HackathonPartner[] {
  ensureDataDir();
  if (!fs.existsSync(PARTNERS_FILE)) {
    atomicWriteJson(PARTNERS_FILE, DEFAULT_PARTNERS);
    return DEFAULT_PARTNERS;
  }
  try {
    const raw = fs.readFileSync(PARTNERS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : DEFAULT_PARTNERS;
  } catch {
    return DEFAULT_PARTNERS;
  }
}

function writePartners(partners: HackathonPartner[]) {
  atomicWriteJson(PARTNERS_FILE, partners);
}

function isSafeHttpUrl(url: string): boolean {
  if (!url) return true;
  if (url.startsWith('/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function getBaselineHackathon() {
  return {
    id: 32506,
    title: 'Marina Winter STEM Challenge 2027',
    location: 'Online',
    openState: 'upcoming',
    timeLeft: 'Upcoming',
    submissionPeriod: 'Jan 01 - Mar 20, 2027',
    themes: ['Beginner Friendly', 'Design', 'Open Ended'],
    prizeAmount: '$25',
    prizesCounts: { cash: 1, other: 2 },
    registrationsCount: 0,
    organizationName: 'Hack Club Marina Chapter',
    winnersAnnounced: false,
    url: 'https://marina-stem-winter-2027.devpost.com/',
    rulesUrl: 'https://marina-stem-winter-2027.devpost.com/rules',
    participantsUrl: 'https://marina-stem-winter-2027.devpost.com/participants',
    startSubmissionUrl: 'https://marina-stem-winter-2027.devpost.com/challenges/start_a_submission',
    galleryUrl: 'https://marina-stem-winter-2027.devpost.com/project-gallery',
    thumbnailUrl: '',
  };
}

async function fetchLiveDevpost(): Promise<{ live: boolean; syncedAt: string; data: ReturnType<typeof getBaselineHackathon> }> {
  const now = Date.now();
  if (devpostCache && now - devpostCache.fetchedAt < DEVPOST_CACHE_TTL_MS) {
    return devpostCache.payload as { live: boolean; syncedAt: string; data: ReturnType<typeof getBaselineHackathon> };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(DEVPOST_API_URL, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) throw new Error('Devpost API error');
    const json = (await response.json()) as { hackathons?: Array<Record<string, any>> };
    const list = Array.isArray(json?.hackathons) ? json.hackathons : [];
    const match =
      list.find((h) => h?.id === 32506) ||
      list.find((h) => typeof h?.url === 'string' && h.url.includes('marina-stem-winter-2027')) ||
      list[0];

    if (!match) throw new Error('Hackathon not found in response');

    const rawUrl = typeof match.url === 'string' && isSafeHttpUrl(match.url)
      ? match.url.replace(/\/+$/, '') + '/'
      : 'https://marina-stem-winter-2027.devpost.com/';

    const thumbRaw = typeof match.thumbnail_url === 'string' ? match.thumbnail_url : '';
    const thumbnailUrl = thumbRaw.startsWith('//') ? `https:${thumbRaw}` : thumbRaw;

    const result = {
      live: true,
      syncedAt: new Date().toISOString(),
      data: {
        id: Number(match.id) || 32506,
        title: typeof match.title === 'string' ? match.title : 'Marina Winter STEM Challenge 2027',
        location: match.displayed_location?.location || 'Online',
        openState: typeof match.open_state === 'string' ? match.open_state : 'upcoming',
        timeLeft: typeof match.time_left_to_submission === 'string' ? match.time_left_to_submission : 'Upcoming',
        submissionPeriod: typeof match.submission_period_dates === 'string' ? match.submission_period_dates : 'Jan 01 - Mar 20, 2027',
        themes: Array.isArray(match.themes)
          ? match.themes.map((t: any) => (typeof t?.name === 'string' ? t.name : '')).filter(Boolean)
          : ['Beginner Friendly', 'Design', 'Open Ended'],
        prizeAmount: stripHtmlTags(match.prize_amount) || '$25',
        prizesCounts: {
          cash: Number(match.prizes_counts?.cash ?? 1),
          other: Number(match.prizes_counts?.other ?? 2),
        },
        registrationsCount: Number(match.registrations_count ?? 0),
        organizationName: typeof match.organization_name === 'string' ? match.organization_name : 'Hack Club Marina Chapter',
        winnersAnnounced: Boolean(match.winners_announced),
        url: rawUrl,
        rulesUrl: `${rawUrl}rules`,
        participantsUrl: `${rawUrl}participants`,
        startSubmissionUrl: typeof match.start_a_submission_url === 'string' && isSafeHttpUrl(match.start_a_submission_url)
          ? match.start_a_submission_url
          : `${rawUrl}challenges/start_a_submission`,
        galleryUrl: typeof match.submission_gallery_url === 'string' && isSafeHttpUrl(match.submission_gallery_url)
          ? match.submission_gallery_url
          : `${rawUrl}project-gallery`,
        thumbnailUrl: isSafeHttpUrl(thumbnailUrl) ? thumbnailUrl : '',
      },
    };
    devpostCache = { fetchedAt: now, payload: result };
    return result;
  } catch {
    return {
      live: false,
      syncedAt: new Date().toISOString(),
      data: getBaselineHackathon(),
    };
  } finally {
    clearTimeout(timeout);
  }
}

const VALID_TIERS = new Set<CertificateTier>(['participant', 'top10', 'first_place']);
const ID_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const DEFAULT_ISSUED_DATE = 'March 28, 2027';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

const adminSessions = new Map<string, number>();
const failedLoginAttempts = new Map<string, { count: number; resetAt: number }>();

app.set('trust proxy', 1);
app.use(express.json({ limit: '2mb' }));

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function atomicWriteJson(filePath: string, data: unknown) {
  ensureDataDir();
  const resolved = path.resolve(filePath);
  if (!resolved.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid storage path');
  }
  const tmpPath = `${resolved}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, resolved);
}

function readCertificates(): CertificateRecord[] {
  ensureDataDir();
  if (!fs.existsSync(CERT_FILE)) {
    atomicWriteJson(CERT_FILE, []);
    return [];
  }
  try {
    const raw = fs.readFileSync(CERT_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeCertificates(records: CertificateRecord[]) {
  atomicWriteJson(CERT_FILE, records);
}

function readAuthConfig(): AuthConfig | null {
  ensureDataDir();
  if (!fs.existsSync(AUTH_FILE)) return null;
  try {
    const raw = fs.readFileSync(AUTH_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed.salt === 'string' &&
      typeof parsed.hash === 'string' &&
      parsed.salt.length > 0 &&
      parsed.hash.length > 0
    ) {
      return parsed as AuthConfig;
    }
    return null;
  } catch {
    return null;
  }
}

function getEnvPin(): string {
  return (process.env.DEV_PORTAL_PIN ?? '').trim();
}

function hashPinScrypt(pin: string, salt: string): Buffer {
  return crypto.scryptSync(pin, salt, 64);
}

function verifyPin(candidate: string): boolean {
  const cleaned = candidate.trim();
  if (!cleaned) return false;

  const envPin = getEnvPin();
  if (envPin.length > 0) {
    const a = crypto.createHash('sha256').update(cleaned).digest();
    const b = crypto.createHash('sha256').update(envPin).digest();
    return crypto.timingSafeEqual(a, b);
  }

  const saved = readAuthConfig();
  if (!saved) return false;

  const candidateBuf = hashPinScrypt(cleaned, saved.salt);
  const storedBuf = Buffer.from(saved.hash, 'hex');
  if (candidateBuf.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(candidateBuf, storedBuf);
}

function issueSessionToken(): string {
  // Prune expired tokens periodically
  const now = Date.now();
  for (const [token, expiresAt] of adminSessions.entries()) {
    if (expiresAt <= now) adminSessions.delete(token);
  }
  const token = crypto.randomBytes(32).toString('base64url');
  adminSessions.set(token, now + SESSION_TTL_MS);
  return token;
}

function extractBearerToken(req: Request): string | null {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return null;
  const token = auth.slice(7).trim();
  return token || null;
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const expiresAt = adminSessions.get(token);
  if (!expiresAt || expiresAt <= Date.now()) {
    if (token) adminSessions.delete(token);
    res.status(401).json({ error: 'Session expired. Please unlock the Dev Portal again.' });
    return;
  }
  // Sliding expiration while active
  adminSessions.set(token, Date.now() + SESSION_TTL_MS);
  next();
}

function generateCertificateId(existingIds: Set<string>): string {
  for (let attempt = 0; attempt < 100; attempt++) {
    const bytes = crypto.randomBytes(8);
    let chars = '';
    for (let i = 0; i < 8; i++) {
      chars += ID_ALPHABET[bytes[i] % ID_ALPHABET.length];
    }
    const id = `MWSC-2027-${chars.slice(0, 4)}-${chars.slice(4, 8)}`;
    if (!existingIds.has(id)) {
      return id;
    }
  }
  throw new Error('Could not generate a unique certificate ID');
}

function normalizeEmail(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().toLowerCase();
}

function isValidEmail(email: string): boolean {
  if (!email || email.length > 254) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function sanitizeText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().slice(0, maxLen);
}

function normalizeTier(raw: unknown, fallback: CertificateTier = 'participant'): CertificateTier {
  if (typeof raw !== 'string') return fallback;
  const val = raw.trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (val === 'first_place' || val === '1st' || val === '1st_place' || val === 'first' || val === 'winner' || val === '1st_overall_place') {
    return 'first_place';
  }
  if (val === 'top10' || val === 'top_10' || val === 'top_10_recognition' || val === 'recognition' || val === 'finalist') {
    return 'top10';
  }
  if (VALID_TIERS.has(val as CertificateTier)) return val as CertificateTier;
  return fallback;
}

function toPublicCertificate(record: CertificateRecord) {
  return {
    id: record.id,
    name: record.name,
    tier: record.tier,
    projectTitle: record.projectTitle,
    teamName: record.teamName,
    issuedDate: record.issuedDate,
    claimedAt: record.claimedAt,
  };
}

function computeStats(records: CertificateRecord[]) {
  let firstPlace = 0;
  let top10 = 0;
  let participant = 0;
  let claimed = 0;
  for (const r of records) {
    if (r.tier === 'first_place') firstPlace++;
    else if (r.tier === 'top10') top10++;
    else participant++;
    if (r.claimedAt) claimed++;
  }
  return {
    total: records.length,
    firstPlace,
    top10,
    participant,
    claimed,
  };
}

function getClientKey(req: Request): string {
  return (req.ip || req.socket.remoteAddress || 'unknown').toString();
}

function checkLoginRateLimit(key: string): boolean {
  const entry = failedLoginAttempts.get(key);
  if (!entry) return true;
  if (entry.resetAt <= Date.now()) {
    failedLoginAttempts.delete(key);
    return true;
  }
  return entry.count < 15;
}

function recordLoginFailure(key: string) {
  const now = Date.now();
  const entry = failedLoginAttempts.get(key);
  if (!entry || entry.resetAt <= now) {
    failedLoginAttempts.set(key, { count: 1, resetAt: now + 15 * 60 * 1000 });
  } else {
    entry.count++;
  }
}

function clearLoginFailures(key: string) {
  failedLoginAttempts.delete(key);
}

/* ============================================================
 * Live Devpost Hackathon Data & Partners Endpoints
 * ============================================================ */

app.get('/api/hackathon/live', async (_req, res) => {
  const result = await fetchLiveDevpost();
  res.json({
    live: result.live,
    syncedAt: result.syncedAt,
    ...result.data,
    partners: readPartners(),
  });
});

app.get('/api/partners', (_req, res) => {
  res.json({ partners: readPartners() });
});

app.post('/api/admin/partners', requireAdmin, (req, res) => {
  const name = sanitizeText(req.body?.name, 100);
  const role = sanitizeText(req.body?.role, 80) || 'Partner';
  const url = sanitizeText(req.body?.url, 300);
  const logoUrl = sanitizeText(req.body?.logoUrl, 300);

  if (!name) {
    res.status(400).json({ error: 'Partner name is required.' });
    return;
  }
  if (!isSafeHttpUrl(url) || !isSafeHttpUrl(logoUrl)) {
    res.status(400).json({ error: 'URLs must use https://, http://, or a local / path.' });
    return;
  }

  const partners = readPartners();
  const next: HackathonPartner = {
    id: `partner-${crypto.randomBytes(4).toString('hex')}`,
    name,
    role,
    url: url || 'https://marina-stem-winter-2027.devpost.com/',
    logoUrl,
  };
  partners.push(next);
  writePartners(partners);
  res.status(201).json({ partner: next, partners });
});

app.delete('/api/admin/partners/:id', requireAdmin, (req, res) => {
  const id = sanitizeText(req.params.id, 80);
  const partners = readPartners();
  const next = partners.filter((p) => p.id !== id);
  if (next.length === partners.length) {
    res.status(404).json({ error: 'Partner not found.' });
    return;
  }
  writePartners(next);
  res.json({ success: true, partners: next });
});

/* ============================================================
 * Public Hackathon Certificate Endpoints (No Auth Required)
 * ============================================================ */

app.get('/api/certificates/verify/:id', (req, res) => {
  const rawId = typeof req.params.id === 'string' ? req.params.id.trim().toUpperCase() : '';
  if (!rawId || rawId.length > 64) {
    res.status(400).json({ valid: false, error: 'Please enter a valid certificate ID.' });
    return;
  }

  const records = readCertificates();
  const match = records.find((r) => r.id.toUpperCase() === rawId);
  if (!match) {
    res.status(404).json({
      valid: false,
      error: 'No certificate matching this ID was found in the official Marina Winter STEM Challenge 2027 registry.',
    });
    return;
  }

  res.json({
    valid: true,
    certificate: toPublicCertificate(match),
  });
});

app.post('/api/certificates/claim', (req, res) => {
  const email = normalizeEmail(req.body?.email);
  if (!isValidEmail(email)) {
    res.status(400).json({ found: false, error: 'Please enter a valid email address.' });
    return;
  }

  const records = readCertificates();
  const idx = records.findIndex((r) => r.email.toLowerCase() === email);
  if (idx === -1) {
    res.status(404).json({
      found: false,
      error:
        'We could not find a certificate assigned to that email yet. Check that you used the email from your Devpost submission, or contact yohanychang@gmail.com.',
    });
    return;
  }

  const target = records[idx];
  if (!target.claimedAt) {
    const nowIso = new Date().toISOString();
    records[idx] = { ...target, claimedAt: nowIso, updatedAt: nowIso };
    writeCertificates(records);
  }

  res.json({
    found: true,
    certificate: toPublicCertificate(records[idx]),
  });
});

/* ============================================================
 * Admin Dev Portal Authentication Endpoints
 * ============================================================ */

app.get('/api/admin/status', (_req, res) => {
  if (getEnvPin().length > 0) {
    res.json({ configured: true, source: 'env' });
    return;
  }
  const saved = readAuthConfig();
  if (saved) {
    res.json({ configured: true, source: 'setup' });
    return;
  }
  res.json({ configured: false, source: 'none' });
});

app.post('/api/admin/setup', (req, res) => {
  if (getEnvPin().length > 0 || readAuthConfig()) {
    res.status(409).json({ error: 'Admin PIN is already configured. Please sign in.' });
    return;
  }

  const pin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';
  if (pin.length < 4 || pin.length > 64) {
    res.status(400).json({ error: 'Please choose a PIN or password between 4 and 64 characters.' });
    return;
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const hash = hashPinScrypt(pin, salt).toString('hex');
  atomicWriteJson(AUTH_FILE, {
    salt,
    hash,
    createdAt: new Date().toISOString(),
  } satisfies AuthConfig);

  const token = issueSessionToken();
  res.status(201).json({ token, configured: true });
});

app.post('/api/admin/login', (req, res) => {
  const clientKey = getClientKey(req);
  if (!checkLoginRateLimit(clientKey)) {
    res.status(429).json({ error: 'Too many incorrect attempts. Please wait 15 minutes and try again.' });
    return;
  }

  if (getEnvPin().length === 0 && !readAuthConfig()) {
    res.status(400).json({ error: 'No admin PIN is set up yet. Complete first-time setup first.' });
    return;
  }

  const pin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';
  if (!verifyPin(pin)) {
    recordLoginFailure(clientKey);
    res.status(401).json({ error: 'Incorrect PIN. Please try again.' });
    return;
  }

  clearLoginFailures(clientKey);
  const token = issueSessionToken();
  res.json({ token });
});

app.post('/api/admin/logout', (req, res) => {
  const token = extractBearerToken(req);
  if (token) adminSessions.delete(token);
  res.json({ success: true });
});

/* ============================================================
 * Protected Admin Certificate Registry CRUD Endpoints
 * ============================================================ */

app.get('/api/admin/certificates', requireAdmin, (_req, res) => {
  const records = readCertificates();
  res.json({
    certificates: records,
    stats: computeStats(records),
  });
});

app.post('/api/admin/certificates', requireAdmin, (req, res) => {
  const name = sanitizeText(req.body?.name, 120);
  const email = normalizeEmail(req.body?.email);
  const tier = normalizeTier(req.body?.tier, 'participant');
  const projectTitle = sanitizeText(req.body?.projectTitle, 160);
  const teamName = sanitizeText(req.body?.teamName, 120);
  const issuedDate = sanitizeText(req.body?.issuedDate, 60) || DEFAULT_ISSUED_DATE;

  if (!name) {
    res.status(400).json({ error: 'Recipient full name is required.' });
    return;
  }
  if (!isValidEmail(email)) {
    res.status(400).json({ error: 'A valid recipient email address is required.' });
    return;
  }

  const records = readCertificates();
  if (records.some((r) => r.email.toLowerCase() === email)) {
    res.status(409).json({ error: 'A certificate is already assigned to that email address.' });
    return;
  }

  const existingIds = new Set(records.map((r) => r.id.toUpperCase()));
  const nowIso = new Date().toISOString();
  const newRecord: CertificateRecord = {
    id: generateCertificateId(existingIds),
    name,
    email,
    tier,
    projectTitle,
    teamName,
    issuedDate,
    claimedAt: null,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  records.unshift(newRecord);
  writeCertificates(records);
  res.status(201).json({ certificate: newRecord, stats: computeStats(records) });
});

app.post('/api/admin/certificates/bulk', requireAdmin, (req, res) => {
  const rows = Array.isArray(req.body?.rows) ? req.body.rows : null;
  if (!rows || rows.length === 0) {
    res.status(400).json({ error: 'No rows provided for import.' });
    return;
  }
  if (rows.length > 1000) {
    res.status(400).json({ error: 'Bulk import is limited to 1,000 rows per batch.' });
    return;
  }

  const defaultTier = normalizeTier(req.body?.defaultTier, 'participant');
  const defaultIssuedDate = sanitizeText(req.body?.defaultIssuedDate, 60) || DEFAULT_ISSUED_DATE;

  const records = readCertificates();
  const existingEmails = new Set(records.map((r) => r.email.toLowerCase()));
  const existingIds = new Set(records.map((r) => r.id.toUpperCase()));

  const created: CertificateRecord[] = [];
  const skipped: string[] = [];
  const errors: string[] = [];
  const nowIso = new Date().toISOString();

  for (let i = 0; i < rows.length; i++) {
    const raw = rows[i];
    const name = sanitizeText(raw?.name, 120);
    const email = normalizeEmail(raw?.email);
    if (!name || !isValidEmail(email)) {
      errors.push(`Row ${i + 1}: invalid name or email.`);
      continue;
    }
    if (existingEmails.has(email)) {
      skipped.push(email);
      continue;
    }

    const tier = raw?.tier ? normalizeTier(raw.tier, defaultTier) : defaultTier;
    const projectTitle = sanitizeText(raw?.projectTitle, 160);
    const teamName = sanitizeText(raw?.teamName, 120);
    const issuedDate = sanitizeText(raw?.issuedDate, 60) || defaultIssuedDate;
    const id = generateCertificateId(existingIds);

    existingEmails.add(email);
    existingIds.add(id);

    const record: CertificateRecord = {
      id,
      name,
      email,
      tier,
      projectTitle,
      teamName,
      issuedDate,
      claimedAt: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    created.push(record);
  }

  if (created.length > 0) {
    const nextRecords = [...created, ...records];
    writeCertificates(nextRecords);
    res.status(201).json({
      createdCount: created.length,
      skippedCount: skipped.length,
      errors,
      certificates: nextRecords,
      stats: computeStats(nextRecords),
    });
    return;
  }

  res.json({
    createdCount: 0,
    skippedCount: skipped.length,
    errors,
    certificates: records,
    stats: computeStats(records),
  });
});

app.patch('/api/admin/certificates/:id', requireAdmin, (req, res) => {
  const id = typeof req.params.id === 'string' ? req.params.id.trim().toUpperCase() : '';
  const records = readCertificates();
  const idx = records.findIndex((r) => r.id.toUpperCase() === id);
  if (idx === -1) {
    res.status(404).json({ error: 'Certificate record not found.' });
    return;
  }

  const current = records[idx];
  const nextName = req.body?.name !== undefined ? sanitizeText(req.body.name, 120) : current.name;
  const nextEmail = req.body?.email !== undefined ? normalizeEmail(req.body.email) : current.email;
  const nextTier = req.body?.tier !== undefined ? normalizeTier(req.body.tier, current.tier) : current.tier;
  const nextProjectTitle =
    req.body?.projectTitle !== undefined ? sanitizeText(req.body.projectTitle, 160) : current.projectTitle;
  const nextTeamName =
    req.body?.teamName !== undefined ? sanitizeText(req.body.teamName, 120) : current.teamName;
  const nextIssuedDate =
    req.body?.issuedDate !== undefined ? sanitizeText(req.body.issuedDate, 60) || DEFAULT_ISSUED_DATE : current.issuedDate;

  if (!nextName) {
    res.status(400).json({ error: 'Recipient name cannot be empty.' });
    return;
  }
  if (!isValidEmail(nextEmail)) {
    res.status(400).json({ error: 'Please provide a valid email address.' });
    return;
  }

  const duplicate = records.some((r, i) => i !== idx && r.email.toLowerCase() === nextEmail);
  if (duplicate) {
    res.status(409).json({ error: 'Another certificate is already assigned to that email address.' });
    return;
  }

  const updated: CertificateRecord = {
    ...current,
    name: nextName,
    email: nextEmail,
    tier: nextTier,
    projectTitle: nextProjectTitle,
    teamName: nextTeamName,
    issuedDate: nextIssuedDate,
    updatedAt: new Date().toISOString(),
  };

  records[idx] = updated;
  writeCertificates(records);
  res.json({ certificate: updated, stats: computeStats(records) });
});

app.delete('/api/admin/certificates/:id', requireAdmin, (req, res) => {
  const id = typeof req.params.id === 'string' ? req.params.id.trim().toUpperCase() : '';
  const records = readCertificates();
  const nextRecords = records.filter((r) => r.id.toUpperCase() !== id);
  if (nextRecords.length === records.length) {
    res.status(404).json({ error: 'Certificate record not found.' });
    return;
  }
  writeCertificates(nextRecords);
  res.json({ success: true, stats: computeStats(nextRecords) });
});

app.get('/api/admin/certificates/export', requireAdmin, (_req, res) => {
  const records = readCertificates();
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Content-Disposition', 'attachment; filename="marina-winter-2027-certificates.json"');
  res.send(JSON.stringify(records, null, 2));
});

/* Preserve legacy read endpoint harmlessly if anything references it */
app.get('/api/finances', (_req, res) => {
  ensureDataDir();
  if (!fs.existsSync(FINANCES_FILE)) {
    res.json([]);
    return;
  }
  try {
    const data = JSON.parse(fs.readFileSync(FINANCES_FILE, 'utf8'));
    res.json(Array.isArray(data) ? data : []);
  } catch {
    res.json([]);
  }
});

async function startServer() {
  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const KNOWN_ROUTES = new Set([
      '/',
      '/index.html',
      '/overview',
      '/about',
      '/schedule',
      '/rules',
      '/prizes',
      '/partners',
      '/claim',
      '/verify',
      '/instagram',
      '/dev-portal',
      '/president',
    ]);
    app.use(express.static(path.join(process.cwd(), 'dist')));
    app.get('*', (req, res) => {
      const normalized = (req.path.replace(/\/+/g, '/').replace(/\/+$/, '') || '/').toLowerCase();
      if (!KNOWN_ROUTES.has(normalized)) {
        res.status(404).sendFile(path.join(process.cwd(), 'dist', 'index.html'));
        return;
      }
      res.sendFile(path.join(process.cwd(), 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
