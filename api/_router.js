import { Router } from 'express';
import fs from 'fs';
import path from 'path';
import { Converter } from 'opencc-js';

const toTraditionalTw = Converter({ from: 'cn', to: 'twp' });
const PROTECTED_TERM_RE =
  /(@[\w.-]+|https?:\/\/\S+|[^\s@]+@[^\s@]+\.[^\s@]+|\$\d[\d,]*(?:\.\d+)?\+?|\bHack Club Marina Chapter\b|\bHack Club Marina\b|\bMarina High School\b|\bCognita Solutions\b|\bHBHS Build Club\b|\bHack Club Bank\b|\bHack Club\b|\bDevpost\b|\bYohan Chang\b|\bMarina\b|\bSTEM\b|\bHCB\b|\bInstagram\b)/gi;

const PARTNERS_SEED_FILE = path.resolve(process.cwd(), 'data', 'partners.json');
const DEVPOST_API_URL = 'https://devpost.com/api/hackathons?search=Marina+Winter+STEM';
const GOOGLE_TRANSLATE_URL = 'https://translate.googleapis.com/translate_a/single';
const DEVPOST_CACHE_TTL_MS = 60 * 1000;
const TRANSLATION_CACHE_MAX = 2500;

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
    logoUrl: '/assets/aistudio/9e9c4097b_logo__1__e1056cda.png',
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

const COUNTRY_TO_LANG = {
  US: 'en', GB: 'en', CA: 'en', AU: 'en', NZ: 'en', IE: 'en', ZA: 'en',
  NG: 'en', KE: 'en', GH: 'en', JM: 'en', TT: 'en', BS: 'en', BB: 'en',
  MX: 'es', ES: 'es', AR: 'es', CO: 'es', PE: 'es', CL: 'es', VE: 'es',
  EC: 'es', GT: 'es', CU: 'es', BO: 'es', DO: 'es', HN: 'es', PY: 'es',
  SV: 'es', NI: 'es', CR: 'es', PA: 'es', UY: 'es', PR: 'es', GQ: 'es',
  CN: 'zh-CN',
  TW: 'zh-TW', HK: 'zh-TW', MO: 'zh-TW',
  SG: 'en',
  JP: 'ja',
  KR: 'ko',
  VN: 'vi',
  PH: 'tl',
  FR: 'fr', MC: 'fr', BE: 'fr', LU: 'fr', SN: 'fr', CI: 'fr', CM: 'fr',
  DE: 'de', AT: 'de', CH: 'de', LI: 'de',
  IT: 'it', SM: 'it', VA: 'it',
  BR: 'pt', PT: 'pt', AO: 'pt', MZ: 'pt', CV: 'pt',
  RU: 'ru', BY: 'ru', KZ: 'ru', KG: 'ru',
  UA: 'uk',
  PL: 'pl',
  NL: 'nl', SR: 'nl',
  SE: 'sv', NO: 'no', DK: 'da', FI: 'fi', IS: 'is',
  IN: 'hi',
  PK: 'ur',
  BD: 'bn',
  NP: 'ne',
  LK: 'si',
  ID: 'id',
  MY: 'ms', BN: 'ms',
  TH: 'th',
  KH: 'km', LA: 'lo', MM: 'my',
  SA: 'ar', AE: 'ar', EG: 'ar', MA: 'ar', DZ: 'ar', TN: 'ar', IQ: 'ar',
  JO: 'ar', KW: 'ar', LB: 'ar', OM: 'ar', QA: 'ar', YE: 'ar', BH: 'ar',
  SY: 'ar', LY: 'ar', PS: 'ar', SD: 'ar',
  IL: 'he',
  IR: 'fa', AF: 'fa',
  TR: 'tr', CY: 'tr',
  GR: 'el',
  CZ: 'cs', SK: 'sk', HU: 'hu', RO: 'ro', BG: 'bg', RS: 'sr', HR: 'hr',
  SI: 'sl', LT: 'lt', LV: 'lv', EE: 'et', AL: 'sq', MK: 'mk',
  ET: 'am', TZ: 'sw', UG: 'sw',
  MN: 'mn', GE: 'ka', AM: 'hy', AZ: 'az', UZ: 'uz',
};

// Map language names, aliases, and ISO/BCP-47 codes to Google Translate codes
const GOOGLE_LANG_NAME_TO_CODE = {
  afrikaans: 'af',
  albanian: 'sq',
  amharic: 'am',
  arabic: 'ar',
  armenian: 'hy',
  assamese: 'as',
  aymara: 'ay',
  azerbaijani: 'az',
  bambara: 'bm',
  basque: 'eu',
  belarusian: 'be',
  bengali: 'bn',
  bangla: 'bn',
  bhojpuri: 'bho',
  bosnian: 'bs',
  bulgarian: 'bg',
  burmese: 'my',
  myanmar: 'my',
  catalan: 'ca',
  cebuano: 'ceb',
  chichewa: 'ny',
  nyanja: 'ny',
  chinese: 'zh-CN',
  mandarin: 'zh-CN',
  'chinese (simplified)': 'zh-CN',
  'simplified chinese': 'zh-CN',
  'chinese simplified': 'zh-CN',
  'zh-cn': 'zh-CN',
  'zh-hans': 'zh-CN',
  'chinese (traditional)': 'zh-TW',
  'traditional chinese': 'zh-TW',
  'chinese traditional': 'zh-TW',
  cantonese: 'zh-TW',
  taiwanese: 'zh-TW',
  taiwan: 'zh-TW',
  'zh-tw': 'zh-TW',
  'zh-hk': 'zh-TW',
  'zh-mo': 'zh-TW',
  'zh-hant': 'zh-TW',
  corsican: 'co',
  croatian: 'hr',
  czech: 'cs',
  danish: 'da',
  dhivehi: 'dv',
  divehi: 'dv',
  dogri: 'doi',
  dutch: 'nl',
  english: 'en',
  esperanto: 'eo',
  estonian: 'et',
  ewe: 'ee',
  filipino: 'tl',
  tagalog: 'tl',
  fil: 'tl',
  finnish: 'fi',
  french: 'fr',
  frisian: 'fy',
  galician: 'gl',
  georgian: 'ka',
  german: 'de',
  greek: 'el',
  guarani: 'gn',
  gujarati: 'gu',
  'haitian creole': 'ht',
  haitian: 'ht',
  hausa: 'ha',
  hawaiian: 'haw',
  hebrew: 'iw',
  he: 'iw',
  iw: 'iw',
  hindi: 'hi',
  hmong: 'hmn',
  hungarian: 'hu',
  icelandic: 'is',
  igbo: 'ig',
  ilocano: 'ilo',
  indonesian: 'id',
  irish: 'ga',
  italian: 'it',
  japanese: 'ja',
  javanese: 'jw',
  jv: 'jw',
  kannada: 'kn',
  kazakh: 'kk',
  khmer: 'km',
  cambodian: 'km',
  kinyarwanda: 'rw',
  konkani: 'gom',
  korean: 'ko',
  krio: 'kri',
  kurdish: 'ku',
  'kurdish (kurmanji)': 'ku',
  'kurdish (sorani)': 'ckb',
  kyrgyz: 'ky',
  lao: 'lo',
  latin: 'la',
  latvian: 'lv',
  lingala: 'ln',
  lithuanian: 'lt',
  luganda: 'lg',
  luxembourgish: 'lb',
  macedonian: 'mk',
  maithili: 'mai',
  malagasy: 'mg',
  malay: 'ms',
  malayalam: 'ml',
  maltese: 'mt',
  maori: 'mi',
  marathi: 'mr',
  'meiteilon (manipuri)': 'mni-Mtei',
  mizo: 'lus',
  mongolian: 'mn',
  nepali: 'ne',
  norwegian: 'no',
  nb: 'no',
  odia: 'or',
  oriya: 'or',
  oromo: 'om',
  pashto: 'ps',
  persian: 'fa',
  farsi: 'fa',
  polish: 'pl',
  portuguese: 'pt',
  punjabi: 'pa',
  quechua: 'qu',
  romanian: 'ro',
  russian: 'ru',
  samoan: 'sm',
  sanskrit: 'sa',
  'scots gaelic': 'gd',
  'scottish gaelic': 'gd',
  sepedi: 'nso',
  serbian: 'sr',
  sesotho: 'st',
  shona: 'sn',
  sindhi: 'sd',
  sinhala: 'si',
  sinhalese: 'si',
  slovak: 'sk',
  slovenian: 'sl',
  somali: 'so',
  spanish: 'es',
  sundanese: 'su',
  swahili: 'sw',
  swedish: 'sv',
  tajik: 'tg',
  tamil: 'ta',
  tatar: 'tt',
  telugu: 'te',
  thai: 'th',
  tigrinya: 'ti',
  tsonga: 'ts',
  turkish: 'tr',
  turkmen: 'tk',
  twi: 'ak',
  ukrainian: 'uk',
  urdu: 'ur',
  uyghur: 'ug',
  uzbek: 'uz',
  vietnamese: 'vi',
  welsh: 'cy',
  xhosa: 'xh',
  yiddish: 'yi',
  yoruba: 'yo',
  zulu: 'zu',
};

const VALID_GOOGLE_CODES = new Set(Object.values(GOOGLE_LANG_NAME_TO_CODE));

let devpostCache = null;
const translationCache = new Map();

function stripHtmlTags(input) {
  if (typeof input !== 'string') return '';
  return input.replace(/<[^>]*>/g, '').trim();
}

function isSafeHttpUrl(url) {
  if (!url || typeof url !== 'string') return true;
  if (url.startsWith('/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function sanitizePartner(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = typeof raw.id === 'string' ? raw.id.trim().slice(0, 80) : '';
  const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 100) : '';
  const role = typeof raw.role === 'string' ? raw.role.trim().slice(0, 80) : 'Partner';
  const url = typeof raw.url === 'string' && isSafeHttpUrl(raw.url) ? raw.url.trim().slice(0, 300) : '';
  const logoUrl =
    typeof raw.logoUrl === 'string' && isSafeHttpUrl(raw.logoUrl) ? raw.logoUrl.trim().slice(0, 300) : '';
  if (!id || !name) return null;
  return {
    id,
    name,
    role: role || 'Partner',
    url: url || 'https://marina-stem-winter-2027.devpost.com/',
    logoUrl,
  };
}

function readPartners() {
  try {
    if (!fs.existsSync(PARTNERS_SEED_FILE)) return DEFAULT_PARTNERS;
    const parsed = JSON.parse(fs.readFileSync(PARTNERS_SEED_FILE, 'utf8'));
    if (!Array.isArray(parsed)) return DEFAULT_PARTNERS;
    const cleaned = parsed.map(sanitizePartner).filter(Boolean);
    return cleaned.length > 0 ? cleaned : DEFAULT_PARTNERS;
  } catch {
    return DEFAULT_PARTNERS;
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
      typeof match.url === 'string' &&
      isSafeHttpUrl(match.url) &&
      new URL(match.url).hostname.endsWith('.devpost.com')
        ? match.url.replace(/\/+$/, '') + '/'
        : 'https://marina-stem-winter-2027.devpost.com/';

    const thumbRaw = typeof match.thumbnail_url === 'string' ? match.thumbnail_url : '';
    const thumbnailUrl = thumbRaw.startsWith('//') ? `https:${thumbRaw}` : thumbRaw;

    const result = {
      live: true,
      syncedAt: new Date().toISOString(),
      data: {
        id: Number(match.id) || 32506,
        title: typeof match.title === 'string' ? stripHtmlTags(match.title).slice(0, 140) : 'Marina Winter STEM Challenge 2027',
        location: stripHtmlTags(match.displayed_location?.location).slice(0, 80) || 'Online',
        openState: typeof match.open_state === 'string' ? match.open_state.slice(0, 40) : 'upcoming',
        timeLeft: typeof match.time_left_to_submission === 'string' ? stripHtmlTags(match.time_left_to_submission).slice(0, 80) : 'Upcoming',
        submissionPeriod: typeof match.submission_period_dates === 'string' ? stripHtmlTags(match.submission_period_dates).slice(0, 80) : 'Jan 01 - Mar 20, 2027',
        themes: Array.isArray(match.themes)
          ? match.themes.map((t) => (typeof t?.name === 'string' ? stripHtmlTags(t.name).slice(0, 40) : '')).filter(Boolean).slice(0, 10)
          : ['Beginner Friendly', 'Design', 'Open Ended'],
        prizeAmount: stripHtmlTags(match.prize_amount).slice(0, 40) || '$25',
        prizesCounts: {
          cash: Number(match.prizes_counts?.cash ?? 1),
          other: Number(match.prizes_counts?.other ?? 2),
        },
        registrationsCount: Number(match.registrations_count ?? 0),
        organizationName: typeof match.organization_name === 'string' ? stripHtmlTags(match.organization_name).slice(0, 100) : 'Hack Club Marina Chapter',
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

function normalizeCountryHeader(raw) {
  if (typeof raw !== 'string') return '';
  const code = raw.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(code) || code === 'XX' || code === 'T1') return '';
  return code;
}

function parseAcceptLanguage(header) {
  if (typeof header !== 'string' || !header.trim()) return '';
  const first = header.split(',')[0]?.split(';')[0]?.trim();
  if (!first || first === '*') return '';
  const norm = first.toLowerCase().replace(/_/g, '-');
  if (norm.startsWith('zh-hant') || /^zh-(tw|hk|mo)\b/.test(norm)) {
    return 'zh-TW';
  }
  if (norm === 'zh-cn' || norm.startsWith('zh-hans') || /^zh-cn\b/.test(norm)) {
    return 'zh-CN';
  }
  if (norm.startsWith('zh')) {
    return 'zh-TW';
  }
  const base = norm.split('-')[0];
  return /^[a-z]{2,3}$/.test(base) ? base : '';
}

function resolveGoogleTranslateCode(rawTarget) {
  const lower = rawTarget.trim().toLowerCase();
  if (!lower) return null;

  if (GOOGLE_LANG_NAME_TO_CODE[lower]) {
    return GOOGLE_LANG_NAME_TO_CODE[lower];
  }

  for (const code of VALID_GOOGLE_CODES) {
    if (code.toLowerCase() === lower) {
      return code;
    }
  }

  if (lower.includes('-')) {
    const base = lower.split('-')[0];
    if (VALID_GOOGLE_CODES.has(base)) {
      return base;
    }
  }

  return null;
}

function setCachedTranslation(key, value) {
  if (translationCache.size >= TRANSLATION_CACHE_MAX) {
    const firstKey = translationCache.keys().next().value;
    if (firstKey !== undefined) translationCache.delete(firstKey);
  }
  translationCache.set(key, value);
}

function maskProtectedTerms(text) {
  const tokens = [];
  const masked = text.replace(PROTECTED_TERM_RE, (match) => {
    const idx = tokens.length;
    tokens.push(match);
    return `[990${idx}]`;
  });
  return { masked, tokens };
}

function unmaskProtectedTerms(text, tokens) {
  if (!tokens || tokens.length === 0) return text;
  return text.replace(/[\[【［]\s*990(\d+)\s*[\]】］]/g, (full, numStr) => {
    const idx = Number(numStr);
    return idx >= 0 && idx < tokens.length ? tokens[idx] : full;
  });
}

function escapeHtml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function unescapeHtml(text) {
  return text
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&amp;/gi, '&');
}

async function fetchGoogleTranslateRaw(googleCode, text) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);
  try {
    const body = new URLSearchParams({
      client: 'gtx',
      sl: 'en',
      tl: googleCode,
      dt: 't',
      q: text,
    });

    const response = await fetch(GOOGLE_TRANSLATE_URL, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
        'User-Agent': 'Mozilla/5.0 (compatible; MarinaHackathonBot/1.0)',
        Accept: 'application/json',
      },
      body,
    });

    if (!response.ok) {
      const err = new Error(`Google Translate responded with status ${response.status}.`);
      err.status = response.status;
      throw err;
    }

    const payload = await response.json();
    const segments = Array.isArray(payload?.[0]) ? payload[0] : [];
    return segments
      .map((seg) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : ''))
      .join('');
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchGoogleClients5Batch(googleCode, maskedList) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);
  try {
    const joined = maskedList.map((s) => s.replace(/\|\|/g, '/')).join(' || ');
    const url =
      'https://clients5.google.com/translate_a/t?' +
      new URLSearchParams({
        client: 'dict-chrome-ex',
        sl: 'en',
        tl: googleCode,
        q: joined,
      }).toString();

    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0',
        Accept: 'application/json',
      },
    });
    if (!response.ok) {
      throw new Error(`Google Translate mirror responded with status ${response.status}.`);
    }
    const payload = await response.json();
    const text = Array.isArray(payload) && typeof payload[0] === 'string' ? payload[0] : '';
    if (!text) throw new Error('Empty response from Google Translate mirror.');
    if (maskedList.length === 1) return [text];
    const parts = text.split(/\s*\|\|\s*/);
    if (parts.length === maskedList.length) {
      return parts;
    }
    throw new Error('Delimiter mismatch from Google Translate mirror.');
  } finally {
    clearTimeout(timeout);
  }
}

function finalizeTranslatedString(rawTranslated, originalString, tokens, googleCode) {
  let result = unmaskProtectedTerms(rawTranslated, tokens).trim();
  if (!result) result = originalString;
  if (googleCode === 'zh-TW') {
    result = toTraditionalTw(result);
  }
  return result;
}

async function translateBatchWithGoogle(googleCode, strings) {
  const prepared = strings.map((orig) => {
    const clean = orig.replace(/\r?\n+/g, ' ');
    const { masked, tokens } = maskProtectedTerms(clean);
    return { orig, clean, masked, tokens };
  });

  // Group into 12-item batches executed in parallel for fast, consistent responses
  const SUBCHUNK_MAX_ITEMS = 12;
  const SUBCHUNK_MAX_CHARS = 1400;
  const chunks = [];
  let current = [];
  let currentChars = 0;

  for (let i = 0; i < prepared.length; i += 1) {
    const htmlLen = prepared[i].masked.length + 12;
    if (
      current.length > 0 &&
      (current.length >= SUBCHUNK_MAX_ITEMS || currentChars + htmlLen > SUBCHUNK_MAX_CHARS)
    ) {
      chunks.push(current);
      current = [];
      currentChars = 0;
    }
    current.push({ index: i, ...prepared[i] });
    currentChars += htmlLen;
  }
  if (current.length > 0) {
    chunks.push(current);
  }

  const results = new Array(strings.length);

  await Promise.all(
    chunks.map(async (chunk) => {
      try {
        if (chunk.length === 1) {
          const item = chunk[0];
          const raw = await fetchGoogleTranslateRaw(googleCode, item.masked);
          results[item.index] = finalizeTranslatedString(raw, item.orig, item.tokens, googleCode);
          return;
        }

        const htmlBatch = chunk.map((item) => `<p>${escapeHtml(item.masked)}</p>`).join('');
        const rawBatch = await fetchGoogleTranslateRaw(googleCode, htmlBatch);
        const pMatches = [...rawBatch.matchAll(/<p>([\s\S]*?)<\/p>/gi)].map((m) =>
          unescapeHtml(m[1])
        );

        if (pMatches.length === chunk.length) {
          for (let k = 0; k < chunk.length; k += 1) {
            const item = chunk[k];
            results[item.index] = finalizeTranslatedString(
              pMatches[k],
              item.orig,
              item.tokens,
              googleCode
            );
          }
          return;
        }
      } catch {
        // Fall through to mirror/single-item fallback cleanly
      }

      // Fast delimiter-batched fallback via clients5 Google Translate mirror
      try {
        const translatedParts = await fetchGoogleClients5Batch(
          googleCode,
          chunk.map((c) => c.masked)
        );
        for (let k = 0; k < chunk.length; k += 1) {
          const item = chunk[k];
          results[item.index] = finalizeTranslatedString(
            translatedParts[k],
            item.orig,
            item.tokens,
            googleCode
          );
        }
        return;
      } catch {
        // Final fallback: concurrency-bounded single-item mirror calls
      }

      const CONCURRENCY = 4;
      for (let k = 0; k < chunk.length; k += CONCURRENCY) {
        const slice = chunk.slice(k, k + CONCURRENCY);
        const translatedSlice = await Promise.all(
          slice.map(async (item) => {
            const [single] = await fetchGoogleClients5Batch(googleCode, [item.masked]);
            return single;
          })
        );
        for (let s = 0; s < slice.length; s += 1) {
          const item = slice[s];
          results[item.index] = finalizeTranslatedString(
            translatedSlice[s],
            item.orig,
            item.tokens,
            googleCode
          );
        }
      }
    })
  );

  return results;
}

export function createApiRouter() {
  const router = Router();

  router.get('/hackathon/live', async (_req, res) => {
    const result = await fetchLiveDevpost();
    res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
    res.json({
      live: result.live,
      syncedAt: result.syncedAt,
      ...result.data,
      partners: readPartners(),
    });
  });

  router.get('/partners', (_req, res) => {
    res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
    res.json({ partners: readPartners() });
  });

  router.get('/locale', (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store');
    const countryCode =
      normalizeCountryHeader(req.headers['x-vercel-ip-country']) ||
      normalizeCountryHeader(req.headers['cf-ipcountry']) ||
      normalizeCountryHeader(req.headers['x-country-code']) ||
      normalizeCountryHeader(req.headers['x-appengine-country']) ||
      null;

    if (countryCode && COUNTRY_TO_LANG[countryCode]) {
      res.json({
        countryCode,
        language: COUNTRY_TO_LANG[countryCode],
        source: 'geo',
      });
      return;
    }

    const acceptLang = parseAcceptLanguage(req.headers['accept-language']);
    if (acceptLang) {
      res.json({
        countryCode,
        language: acceptLang,
        source: 'accept-language',
      });
      return;
    }

    res.json({
      countryCode,
      language: 'en',
      source: 'default',
    });
  });

  router.post('/translate', async (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store');
    const rawTarget = typeof req.body?.targetLang === 'string' ? req.body.targetLang.trim() : '';
    const rawStrings = Array.isArray(req.body?.strings) ? req.body.strings : null;

    if (!rawTarget || rawTarget.length > 60 || !/^[\p{L}\p{N}\s\-(),.'’]+$/u.test(rawTarget)) {
      res.status(400).json({ error: 'Invalid target language.' });
      return;
    }
    if (!rawStrings || rawStrings.length === 0 || rawStrings.length > 120) {
      res.status(400).json({ error: 'Provide between 1 and 120 strings to translate.' });
      return;
    }

    const strings = rawStrings.map((item) => (typeof item === 'string' ? item.slice(0, 1200) : ''));
    if (strings.some((s) => s.length === 0)) {
      res.status(400).json({ error: 'All translation entries must be non-empty strings.' });
      return;
    }

    const googleCode = resolveGoogleTranslateCode(rawTarget);
    if (!googleCode) {
      res.status(400).json({
        error: 'Unrecognized language. Try a language name like "Spanish", "Tagalog", or code like "es".',
      });
      return;
    }

    if (googleCode === 'en') {
      res.json({ targetLang: 'en', translations: strings });
      return;
    }

    const results = new Array(strings.length);
    const missingIndices = [];
    const missingStrings = [];

    for (let i = 0; i < strings.length; i += 1) {
      const cacheKey = `${googleCode}::${strings[i]}`;
      if (translationCache.has(cacheKey)) {
        results[i] = translationCache.get(cacheKey);
      } else {
        missingIndices.push(i);
        missingStrings.push(strings[i]);
      }
    }

    if (missingStrings.length > 0) {
      try {
        const translated = await translateBatchWithGoogle(googleCode, missingStrings);
        for (let j = 0; j < missingIndices.length; j += 1) {
          const origIdx = missingIndices[j];
          const val = translated[j] ?? strings[origIdx];
          results[origIdx] = val;
          setCachedTranslation(`${googleCode}::${strings[origIdx]}`, val);
        }
      } catch (err) {
        res.status(502).json({
          error: err instanceof Error ? err.message : 'Google Translate request failed.',
        });
        return;
      }
    }

    res.json({ targetLang: googleCode, translations: results });
  });

  router.use((_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  router.use((_err, _req, res, _next) => {
    res.status(500).json({ error: 'Internal server error.' });
  });

  return router;
}
