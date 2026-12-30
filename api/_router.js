import { Router } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';

const SEED_DATA_DIR = path.resolve(process.cwd(), 'data');
const TMP_DATA_DIR = path.join(os.tmpdir(), 'marina-hackathon-data');
let activeDataDir = null;

const DEVPOST_API_URL = 'https://devpost.com/api/hackathons?search=Marina+Winter+STEM';
const DEVPOST_CACHE_TTL_MS = 60 * 1000;

const DEFAULT_PARTNERS = [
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

const VALID_TIERS = new Set(['participant', 'top10', 'first_place']);
const ID_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const DEFAULT_ISSUED_DATE = 'March 28, 2027';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

let devpostCache = null;
const revokedTokenHashes = new Set();
const failedLoginAttempts = new Map();
const ephemeralFallbackKey = crypto.randomBytes(32);

function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function getDataDir() {
  if (activeDataDir) return activeDataDir;
  try {
    ensureDir(SEED_DATA_DIR);
    const probe = path.join(SEED_DATA_DIR, `.write-probe-${crypto.randomBytes(4).toString('hex')}`);
    fs.writeFileSync(probe, '');
    fs.unlinkSync(probe);
    activeDataDir = SEED_DATA_DIR;
  } catch {
    ensureDir(TMP_DATA_DIR);
    for (const fileName of ['certificates.json', 'partners.json', 'finances.json', 'hackathon-auth.json']) {
      const src = path.join(SEED_DATA_DIR, fileName);
      const dest = path.join(TMP_DATA_DIR, fileName);
      if (fs.existsSync(src) && !fs.existsSync(dest)) {
        try {
          fs.copyFileSync(src, dest);
        } catch {
          // Ignore individual seed copy failures
        }
      }
    }
    activeDataDir = TMP_DATA_DIR;
  }
  return activeDataDir;
}

function getDataFile(fileName) {
  return path.join(getDataDir(), fileName);
}

function atomicWriteJson(fileName, data) {
  const dir = getDataDir();
  ensureDir(dir);
  const resolved = path.resolve(dir, fileName);
  if (!resolved.startsWith(dir + path.sep)) {
    throw new Error('Invalid storage path');
  }
  const tmpPath = `${resolved}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, resolved);
}

function readJsonFile(fileName, fallback) {
  try {
    const target = getDataFile(fileName);
    const seed = path.join(SEED_DATA_DIR, fileName);
    const readPath = fs.existsSync(target) ? target : fs.existsSync(seed) ? seed : null;
    if (!readPath) return fallback;
    return JSON.parse(fs.readFileSync(readPath, 'utf8'));
  } catch {
    return fallback;
  }
}

function stripHtmlTags(input) {
  if (typeof input !== 'string') return '';
  return input.replace(/<[^>]*>/g, '').trim();
}

function readPartners() {
  const parsed = readJsonFile('partners.json', null);
  if (Array.isArray(parsed)) {
    return parsed;
  }
  try {
    atomicWriteJson('partners.json', DEFAULT_PARTNERS);
  } catch {
    // Ignore write failure on read-only paths
  }
  return DEFAULT_PARTNERS;
}

function writePartners(partners) {
  atomicWriteJson('partners.json', partners);
}

function isSafeHttpUrl(url) {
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

async function fetchLiveDevpost() {
  const now = Date.now();
  if (devpostCache && now - devpostCache.fetchedAt < DEVPOST_CACHE_TTL_MS) {
    return devpostCache.payload;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(DEVPOST_API_URL, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) throw new Error('Devpost API error');
    const json = await response.json();
    const list = Array.isArray(json?.hackathons) ? json.hackathons : [];
    const match =
      list.find((h) => h?.id === 32506) ||
      list.find((h) => typeof h?.url === 'string' && h.url.includes('marina-stem-winter-2027')) ||
      list[0];

    if (!match) throw new Error('Hackathon not found in response');

    const rawUrl =
      typeof match.url === 'string' && isSafeHttpUrl(match.url)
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
          ? match.themes.map((t) => (typeof t?.name === 'string' ? t.name : '')).filter(Boolean)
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
        startSubmissionUrl:
          typeof match.start_a_submission_url === 'string' && isSafeHttpUrl(match.start_a_submission_url)
            ? match.start_a_submission_url
            : `${rawUrl}challenges/start_a_submission`,
        galleryUrl:
          typeof match.submission_gallery_url === 'string' && isSafeHttpUrl(match.submission_gallery_url)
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

function readCertificates() {
  const parsed = readJsonFile('certificates.json', null);
  if (Array.isArray(parsed)) {
    return parsed;
  }
  try {
    atomicWriteJson('certificates.json', []);
  } catch {
    // Ignore write failure on read-only paths
  }
  return [];
}

function writeCertificates(records) {
  atomicWriteJson('certificates.json', records);
}

function readAuthConfig() {
  const parsed = readJsonFile('hackathon-auth.json', null);
  if (
    parsed &&
    typeof parsed.salt === 'string' &&
    typeof parsed.hash === 'string' &&
    parsed.salt.length > 0 &&
    parsed.hash.length > 0
  ) {
    return parsed;
  }
  return null;
}

function getEnvPin() {
  return (process.env.DEV_PORTAL_PIN ?? '').trim();
}

function hashPinScrypt(pin, salt) {
  return crypto.scryptSync(pin, salt, 64);
}

function verifyPin(candidate) {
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

function getSessionSigningKey() {
  const envPin = getEnvPin();
  if (envPin.length > 0) {
    return crypto.createHmac('sha256', envPin).update('mwsc-session-v1').digest();
  }
  const saved = readAuthConfig();
  if (saved) {
    return crypto.createHmac('sha256', saved.hash).update(saved.salt).update('mwsc-session-v1').digest();
  }
  return ephemeralFallbackKey;
}

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function issueSessionToken() {
  const payload = JSON.stringify({
    exp: Date.now() + SESSION_TTL_MS,
    jti: crypto.randomBytes(12).toString('base64url'),
  });
  const payloadB64 = Buffer.from(payload, 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSigningKey())
    .update(payloadB64)
    .digest('base64url');
  return `${payloadB64}.${sig}`;
}

function verifySessionToken(token) {
  if (!token || revokedTokenHashes.has(hashToken(token))) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return false;

  const expectedSig = crypto
    .createHmac('sha256', getSessionSigningKey())
    .update(payloadB64)
    .digest();
  let providedSig;
  try {
    providedSig = Buffer.from(sigB64, 'base64url');
  } catch {
    return false;
  }
  if (providedSig.length !== expectedSig.length) return false;
  if (!crypto.timingSafeEqual(providedSig, expectedSig)) return false;

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    return typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

function extractBearerToken(req) {
  const auth = req.headers?.authorization;
  if (!auth || typeof auth !== 'string' || !auth.startsWith('Bearer ')) return null;
  const token = auth.slice(7).trim();
  return token || null;
}

function requireAdmin(req, res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (!verifySessionToken(token)) {
    res.status(401).json({ error: 'Session expired. Please unlock the Dev Portal again.' });
    return;
  }
  next();
}

function generateCertificateId(existingIds) {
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

function normalizeEmail(raw) {
  if (typeof raw !== 'string') return '';
  return raw.trim().toLowerCase();
}

function isValidEmail(email) {
  if (!email || email.length > 254) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function sanitizeText(raw, maxLen) {
  if (typeof raw !== 'string') return '';
  return raw.trim().slice(0, maxLen);
}

function normalizeTier(raw, fallback = 'participant') {
  if (typeof raw !== 'string') return fallback;
  const val = raw.trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (
    val === 'first_place' ||
    val === '1st' ||
    val === '1st_place' ||
    val === 'first' ||
    val === 'winner' ||
    val === '1st_overall_place'
  ) {
    return 'first_place';
  }
  if (
    val === 'top10' ||
    val === 'top_10' ||
    val === 'top_10_recognition' ||
    val === 'recognition' ||
    val === 'finalist'
  ) {
    return 'top10';
  }
  if (VALID_TIERS.has(val)) return val;
  return fallback;
}

function toPublicCertificate(record) {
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

function computeStats(records) {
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

function getClientKey(req) {
  return (req.ip || req.socket?.remoteAddress || 'unknown').toString();
}

function checkLoginRateLimit(key) {
  const entry = failedLoginAttempts.get(key);
  if (!entry) return true;
  if (entry.resetAt <= Date.now()) {
    failedLoginAttempts.delete(key);
    return true;
  }
  return entry.count < 15;
}

function recordLoginFailure(key) {
  const now = Date.now();
  const entry = failedLoginAttempts.get(key);
  if (!entry || entry.resetAt <= now) {
    failedLoginAttempts.set(key, { count: 1, resetAt: now + 15 * 60 * 1000 });
  } else {
    entry.count++;
  }
}

function clearLoginFailures(key) {
  failedLoginAttempts.delete(key);
}

function parseBodySafe(req) {
  if (!req.body) return {};
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return typeof req.body === 'object' ? req.body : {};
}

export function createApiRouter() {
  const router = Router();

  /* ============================================================
   * Live Devpost Hackathon Data & Partners Endpoints
   * ============================================================ */

  router.get('/hackathon/live', async (_req, res) => {
    const result = await fetchLiveDevpost();
    res.json({
      live: result.live,
      syncedAt: result.syncedAt,
      ...result.data,
      partners: readPartners(),
    });
  });

  router.get('/partners', (_req, res) => {
    res.json({ partners: readPartners() });
  });

  router.post('/admin/partners', requireAdmin, (req, res) => {
    const body = parseBodySafe(req);
    const name = sanitizeText(body.name, 100);
    const role = sanitizeText(body.role, 80) || 'Partner';
    const url = sanitizeText(body.url, 300);
    const logoUrl = sanitizeText(body.logoUrl, 300);

    if (!name) {
      res.status(400).json({ error: 'Partner name is required.' });
      return;
    }
    if (!isSafeHttpUrl(url) || !isSafeHttpUrl(logoUrl)) {
      res.status(400).json({ error: 'URLs must use https://, http://, or a local / path.' });
      return;
    }

    const partners = readPartners();
    const next = {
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

  router.delete('/admin/partners/:id', requireAdmin, (req, res) => {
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

  router.get('/certificates/verify/:id', (req, res) => {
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

  router.post('/certificates/claim', (req, res) => {
    const body = parseBodySafe(req);
    const email = normalizeEmail(body.email);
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

  router.get('/admin/status', (_req, res) => {
    try {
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
    } catch {
      res.status(500).json({ error: 'Unable to check admin status.' });
    }
  });

  router.post('/admin/setup', (req, res) => {
    try {
      if (getEnvPin().length > 0 || readAuthConfig()) {
        res.status(409).json({ error: 'Admin PIN is already configured. Please sign in.' });
        return;
      }

      const body = parseBodySafe(req);
      const pin = typeof body.pin === 'string' ? body.pin.trim() : '';
      if (pin.length < 4 || pin.length > 64) {
        res.status(400).json({ error: 'Please choose a PIN or password between 4 and 64 characters.' });
        return;
      }

      const salt = crypto.randomBytes(16).toString('hex');
      const hash = hashPinScrypt(pin, salt).toString('hex');
      atomicWriteJson('hackathon-auth.json', {
        salt,
        hash,
        createdAt: new Date().toISOString(),
      });

      const token = issueSessionToken();
      res.status(201).json({ token, configured: true });
    } catch {
      res.status(500).json({ error: 'Could not save admin PIN.' });
    }
  });

  router.post('/admin/login', (req, res) => {
    try {
      const clientKey = getClientKey(req);
      if (!checkLoginRateLimit(clientKey)) {
        res.status(429).json({ error: 'Too many incorrect attempts. Please wait 15 minutes and try again.' });
        return;
      }

      if (getEnvPin().length === 0 && !readAuthConfig()) {
        res.status(400).json({ error: 'No admin PIN is set up yet. Complete first-time setup first.' });
        return;
      }

      const body = parseBodySafe(req);
      const pin = typeof body.pin === 'string' ? body.pin.trim() : '';
      if (!verifyPin(pin)) {
        recordLoginFailure(clientKey);
        res.status(401).json({ error: 'Incorrect PIN. Please try again.' });
        return;
      }

      clearLoginFailures(clientKey);
      const token = issueSessionToken();
      res.json({ token });
    } catch {
      res.status(500).json({ error: 'Could not verify admin PIN.' });
    }
  });

  router.post('/admin/logout', (req, res) => {
    const token = extractBearerToken(req);
    if (token) {
      revokedTokenHashes.add(hashToken(token));
    }
    res.json({ success: true });
  });

  /* ============================================================
   * Protected Admin Certificate Registry CRUD Endpoints
   * ============================================================ */

  router.get('/admin/certificates', requireAdmin, (_req, res) => {
    const records = readCertificates();
    res.json({
      certificates: records,
      stats: computeStats(records),
    });
  });

  router.post('/admin/certificates', requireAdmin, (req, res) => {
    const body = parseBodySafe(req);
    const name = sanitizeText(body.name, 120);
    const email = normalizeEmail(body.email);
    const tier = normalizeTier(body.tier, 'participant');
    const projectTitle = sanitizeText(body.projectTitle, 160);
    const teamName = sanitizeText(body.teamName, 120);
    const issuedDate = sanitizeText(body.issuedDate, 60) || DEFAULT_ISSUED_DATE;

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
    const newRecord = {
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

  router.post('/admin/certificates/bulk', requireAdmin, (req, res) => {
    const body = parseBodySafe(req);
    const rows = Array.isArray(body.rows) ? body.rows : null;
    if (!rows || rows.length === 0) {
      res.status(400).json({ error: 'No rows provided for import.' });
      return;
    }
    if (rows.length > 1000) {
      res.status(400).json({ error: 'Bulk import is limited to 1,000 rows per batch.' });
      return;
    }

    const defaultTier = normalizeTier(body.defaultTier, 'participant');
    const defaultIssuedDate = sanitizeText(body.defaultIssuedDate, 60) || DEFAULT_ISSUED_DATE;

    const records = readCertificates();
    const existingEmails = new Set(records.map((r) => r.email.toLowerCase()));
    const existingIds = new Set(records.map((r) => r.id.toUpperCase()));

    const created = [];
    const skipped = [];
    const errors = [];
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

      created.push({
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
      });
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

  router.patch('/admin/certificates/:id', requireAdmin, (req, res) => {
    const id = typeof req.params.id === 'string' ? req.params.id.trim().toUpperCase() : '';
    const records = readCertificates();
    const idx = records.findIndex((r) => r.id.toUpperCase() === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Certificate record not found.' });
      return;
    }

    const body = parseBodySafe(req);
    const current = records[idx];
    const nextName = body.name !== undefined ? sanitizeText(body.name, 120) : current.name;
    const nextEmail = body.email !== undefined ? normalizeEmail(body.email) : current.email;
    const nextTier = body.tier !== undefined ? normalizeTier(body.tier, current.tier) : current.tier;
    const nextProjectTitle =
      body.projectTitle !== undefined ? sanitizeText(body.projectTitle, 160) : current.projectTitle;
    const nextTeamName =
      body.teamName !== undefined ? sanitizeText(body.teamName, 120) : current.teamName;
    const nextIssuedDate =
      body.issuedDate !== undefined ? sanitizeText(body.issuedDate, 60) || DEFAULT_ISSUED_DATE : current.issuedDate;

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

    const updated = {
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

  router.delete('/admin/certificates/:id', requireAdmin, (req, res) => {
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

  router.get('/admin/certificates/export', requireAdmin, (_req, res) => {
    const records = readCertificates();
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename="marina-winter-2027-certificates.json"');
    res.send(JSON.stringify(records, null, 2));
  });

  router.get('/finances', (_req, res) => {
    const data = readJsonFile('finances.json', []);
    res.json(Array.isArray(data) ? data : []);
  });

  // Always return JSON 404 for unknown API paths
  router.use((_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Always return JSON errors for unexpected middleware/route failures
  router.use((_err, _req, res, _next) => {
    res.status(500).json({ error: 'Internal server error.' });
  });

  return router;
}
