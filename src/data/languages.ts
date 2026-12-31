export interface LanguageOption {
  code: string;
  name: string;
  nativeName: string;
  shortLabel: string;
  rtl?: boolean;
}

export const POPULAR_LANGUAGES: LanguageOption[] = [
  { code: 'en', name: 'English', nativeName: 'English', shortLabel: 'EN' },
  { code: 'es', name: 'Spanish', nativeName: 'Español', shortLabel: 'ES' },
  { code: 'zh-TW', name: 'Chinese (Traditional)', nativeName: '繁體中文', shortLabel: '繁中' },
  { code: 'zh-CN', name: 'Chinese (Simplified)', nativeName: '简体中文', shortLabel: '简中' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', shortLabel: 'JA' },
  { code: 'ko', name: 'Korean', nativeName: '한국어', shortLabel: 'KO' },
  { code: 'vi', name: 'Vietnamese', nativeName: 'Tiếng Việt', shortLabel: 'VI' },
  { code: 'tl', name: 'Tagalog', nativeName: 'Tagalog', shortLabel: 'TL' },
  { code: 'fr', name: 'French', nativeName: 'Français', shortLabel: 'FR' },
  { code: 'de', name: 'German', nativeName: 'Deutsch', shortLabel: 'DE' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português', shortLabel: 'PT' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', shortLabel: 'AR', rtl: true },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', shortLabel: 'HI' },
  { code: 'ru', name: 'Russian', nativeName: 'Русский', shortLabel: 'RU' },
  { code: 'uk', name: 'Ukrainian', nativeName: 'Українська', shortLabel: 'UK' },
  { code: 'it', name: 'Italian', nativeName: 'Italiano', shortLabel: 'IT' },
  { code: 'tr', name: 'Turkish', nativeName: 'Türkçe', shortLabel: 'TR' },
  { code: 'id', name: 'Indonesian', nativeName: 'Bahasa Indonesia', shortLabel: 'ID' },
  { code: 'th', name: 'Thai', nativeName: 'ไทย', shortLabel: 'TH' },
  { code: 'pl', name: 'Polish', nativeName: 'Polski', shortLabel: 'PL' },
];

export const SITE_ORIGIN = 'https://hackathon.marinahackclub.com';

export const NON_LANG_ROUTE_SEGMENTS = new Set([
  'overview',
  'about',
  'schedule',
  'rules',
  'prizes',
  'partners',
  'claim',
  'verify',
  'instagram',
  'dev-portal',
  'president',
  '404',
  'index.html',
  'api',
  'assets',
]);

// All Google Translate language names & codes mapped to canonical URL/BCP-47 codes
export const LANG_ALIAS_TO_CODE: Record<string, string> = {
  afrikaans: 'af',
  af: 'af',
  albanian: 'sq',
  sq: 'sq',
  amharic: 'am',
  am: 'am',
  arabic: 'ar',
  ar: 'ar',
  armenian: 'hy',
  hy: 'hy',
  assamese: 'as',
  as: 'as',
  aymara: 'ay',
  ay: 'ay',
  azerbaijani: 'az',
  az: 'az',
  bambara: 'bm',
  bm: 'bm',
  basque: 'eu',
  eu: 'eu',
  belarusian: 'be',
  be: 'be',
  bengali: 'bn',
  bangla: 'bn',
  bn: 'bn',
  bhojpuri: 'bho',
  bho: 'bho',
  bosnian: 'bs',
  bs: 'bs',
  bulgarian: 'bg',
  bg: 'bg',
  burmese: 'my',
  myanmar: 'my',
  my: 'my',
  catalan: 'ca',
  ca: 'ca',
  cebuano: 'ceb',
  ceb: 'ceb',
  chichewa: 'ny',
  nyanja: 'ny',
  ny: 'ny',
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
  co: 'co',
  croatian: 'hr',
  hr: 'hr',
  czech: 'cs',
  cs: 'cs',
  danish: 'da',
  da: 'da',
  dhivehi: 'dv',
  divehi: 'dv',
  dv: 'dv',
  dogri: 'doi',
  doi: 'doi',
  dutch: 'nl',
  nl: 'nl',
  english: 'en',
  en: 'en',
  esperanto: 'eo',
  eo: 'eo',
  estonian: 'et',
  et: 'et',
  ewe: 'ee',
  ee: 'ee',
  filipino: 'tl',
  tagalog: 'tl',
  fil: 'tl',
  tl: 'tl',
  finnish: 'fi',
  fi: 'fi',
  french: 'fr',
  fr: 'fr',
  frisian: 'fy',
  fy: 'fy',
  galician: 'gl',
  gl: 'gl',
  georgian: 'ka',
  ka: 'ka',
  german: 'de',
  de: 'de',
  greek: 'el',
  el: 'el',
  guarani: 'gn',
  gn: 'gn',
  gujarati: 'gu',
  gu: 'gu',
  'haitian creole': 'ht',
  haitian: 'ht',
  ht: 'ht',
  hausa: 'ha',
  ha: 'ha',
  hawaiian: 'haw',
  haw: 'haw',
  hebrew: 'he',
  he: 'he',
  iw: 'he',
  hindi: 'hi',
  hi: 'hi',
  hmong: 'hmn',
  hmn: 'hmn',
  hungarian: 'hu',
  hu: 'hu',
  icelandic: 'is',
  is: 'is',
  igbo: 'ig',
  ig: 'ig',
  ilocano: 'ilo',
  ilo: 'ilo',
  indonesian: 'id',
  id: 'id',
  irish: 'ga',
  ga: 'ga',
  italian: 'it',
  it: 'it',
  japanese: 'ja',
  ja: 'ja',
  javanese: 'jw',
  jw: 'jw',
  jv: 'jw',
  kannada: 'kn',
  kn: 'kn',
  kazakh: 'kk',
  kk: 'kk',
  khmer: 'km',
  cambodian: 'km',
  km: 'km',
  kinyarwanda: 'rw',
  rw: 'rw',
  konkani: 'gom',
  gom: 'gom',
  korean: 'ko',
  ko: 'ko',
  krio: 'kri',
  kri: 'kri',
  kurdish: 'ku',
  ku: 'ku',
  ckb: 'ckb',
  kyrgyz: 'ky',
  ky: 'ky',
  lao: 'lo',
  lo: 'lo',
  latin: 'la',
  la: 'la',
  latvian: 'lv',
  lv: 'lv',
  lingala: 'ln',
  ln: 'ln',
  lithuanian: 'lt',
  lt: 'lt',
  luganda: 'lg',
  lg: 'lg',
  luxembourgish: 'lb',
  lb: 'lb',
  macedonian: 'mk',
  mk: 'mk',
  maithili: 'mai',
  mai: 'mai',
  malagasy: 'mg',
  mg: 'mg',
  malay: 'ms',
  ms: 'ms',
  malayalam: 'ml',
  ml: 'ml',
  maltese: 'mt',
  mt: 'mt',
  maori: 'mi',
  mi: 'mi',
  marathi: 'mr',
  mr: 'mr',
  'mni-mtei': 'mni-Mtei',
  lus: 'lus',
  mongolian: 'mn',
  mn: 'mn',
  nepali: 'ne',
  ne: 'ne',
  norwegian: 'no',
  no: 'no',
  nb: 'no',
  odia: 'or',
  oriya: 'or',
  or: 'or',
  oromo: 'om',
  om: 'om',
  pashto: 'ps',
  ps: 'ps',
  persian: 'fa',
  farsi: 'fa',
  fa: 'fa',
  polish: 'pl',
  pl: 'pl',
  portuguese: 'pt',
  pt: 'pt',
  punjabi: 'pa',
  pa: 'pa',
  quechua: 'qu',
  qu: 'qu',
  romanian: 'ro',
  ro: 'ro',
  russian: 'ru',
  ru: 'ru',
  samoan: 'sm',
  sm: 'sm',
  sanskrit: 'sa',
  sa: 'sa',
  'scots gaelic': 'gd',
  'scottish gaelic': 'gd',
  gd: 'gd',
  sepedi: 'nso',
  nso: 'nso',
  serbian: 'sr',
  sr: 'sr',
  sesotho: 'st',
  st: 'st',
  shona: 'sn',
  sn: 'sn',
  sindhi: 'sd',
  sd: 'sd',
  sinhala: 'si',
  sinhalese: 'si',
  si: 'si',
  slovak: 'sk',
  sk: 'sk',
  slovenian: 'sl',
  sl: 'sl',
  somali: 'so',
  so: 'so',
  spanish: 'es',
  es: 'es',
  sundanese: 'su',
  su: 'su',
  swahili: 'sw',
  sw: 'sw',
  swedish: 'sv',
  sv: 'sv',
  tajik: 'tg',
  tg: 'tg',
  tamil: 'ta',
  ta: 'ta',
  tatar: 'tt',
  tt: 'tt',
  telugu: 'te',
  te: 'te',
  thai: 'th',
  th: 'th',
  tigrinya: 'ti',
  ti: 'ti',
  tsonga: 'ts',
  ts: 'ts',
  turkish: 'tr',
  tr: 'tr',
  turkmen: 'tk',
  tk: 'tk',
  twi: 'ak',
  ak: 'ak',
  ukrainian: 'uk',
  uk: 'uk',
  urdu: 'ur',
  ur: 'ur',
  uyghur: 'ug',
  ug: 'ug',
  uzbek: 'uz',
  uz: 'uz',
  vietnamese: 'vi',
  vi: 'vi',
  welsh: 'cy',
  cy: 'cy',
  xhosa: 'xh',
  xh: 'xh',
  yiddish: 'yi',
  yi: 'yi',
  yoruba: 'yo',
  yo: 'yo',
  zulu: 'zu',
  zu: 'zu',
};

export function resolveCanonicalLangCode(langOrName: string): string | null {
  const normalized = langOrName.trim().toLowerCase().replace(/_/g, '-');
  if (!normalized) return null;
  if (LANG_ALIAS_TO_CODE[normalized]) {
    return LANG_ALIAS_TO_CODE[normalized];
  }
  const base = normalized.split('-')[0];
  if (base !== 'zh' && LANG_ALIAS_TO_CODE[base]) {
    return LANG_ALIAS_TO_CODE[base];
  }
  return null;
}

export function matchUrlLanguageCode(segment: string): string | null {
  const cleaned = segment.trim().toLowerCase().replace(/_/g, '-');
  if (!cleaned || NON_LANG_ROUTE_SEGMENTS.has(cleaned)) return null;
  if (LANG_ALIAS_TO_CODE[cleaned]) {
    return LANG_ALIAS_TO_CODE[cleaned];
  }
  return null;
}

export function resolveLanguageFromPath(pathname: string): {
  urlLang: string | null;
  subPath: string;
} {
  const segments = pathname.split('/').filter(Boolean);
  if (segments.length === 0) {
    return { urlLang: null, subPath: '/' };
  }

  const matched = matchUrlLanguageCode(segments[0]);
  if (matched) {
    const rest = segments.slice(1).join('/');
    return {
      urlLang: matched,
      subPath: rest ? `/${rest}` : '/',
    };
  }

  return {
    urlLang: null,
    subPath: `/${segments.join('/')}`,
  };
}

export function buildLocalizedPath(subPath: string, langCode: string | null): string {
  const cleanSub =
    !subPath || subPath === '/' || subPath === '/index.html'
      ? ''
      : subPath.startsWith('/')
      ? subPath
      : `/${subPath}`;

  if (!langCode || langCode === 'auto') {
    return cleanSub || '/';
  }

  return cleanSub ? `/${langCode}${cleanSub}` : `/${langCode}`;
}

export const RTL_LANG_KEYS = new Set([
  'ar',
  'he',
  'iw',
  'fa',
  'ur',
  'ps',
  'dv',
  'yi',
  'arabic',
  'hebrew',
  'persian',
  'farsi',
  'urdu',
]);

export function isRtlLanguage(lang: string): boolean {
  const normalized = lang.trim().toLowerCase();
  const base = normalized.split('-')[0];
  return RTL_LANG_KEYS.has(normalized) || RTL_LANG_KEYS.has(base);
}

export function isEnglishLanguage(lang: string): boolean {
  const normalized = lang.trim().toLowerCase();
  return (
    normalized === 'en' ||
    normalized === 'en-us' ||
    normalized === 'en-gb' ||
    normalized === 'english'
  );
}

export function getShortLanguageBadge(lang: string): string {
  const canonical = resolveCanonicalLangCode(lang) || lang;
  const matched = POPULAR_LANGUAGES.find(
    (item) =>
      item.code.toLowerCase() === canonical.toLowerCase() ||
      item.name.toLowerCase() === lang.toLowerCase()
  );
  if (matched) return matched.shortLabel;
  const cleaned = canonical.replace(/[^a-zA-Z\u00C0-\u024F]/g, '').slice(0, 3).toUpperCase();
  return cleaned || 'LANG';
}

export function getLanguageDisplayName(lang: string): string {
  const canonical = resolveCanonicalLangCode(lang) || lang;
  const matched = POPULAR_LANGUAGES.find(
    (item) =>
      item.code.toLowerCase() === canonical.toLowerCase() ||
      item.name.toLowerCase() === lang.toLowerCase()
  );
  if (matched) return matched.name;
  return lang;
}

const TIMEZONE_TO_LOCALE: Record<string, { country: string; language: string }> = {
  'America/Mexico_City': { country: 'MX', language: 'es' },
  'America/Cancun': { country: 'MX', language: 'es' },
  'America/Monterrey': { country: 'MX', language: 'es' },
  'America/Tijuana': { country: 'MX', language: 'es' },
  'America/Bogota': { country: 'CO', language: 'es' },
  'America/Lima': { country: 'PE', language: 'es' },
  'America/Santiago': { country: 'CL', language: 'es' },
  'America/Argentina/Buenos_Aires': { country: 'AR', language: 'es' },
  'America/Sao_Paulo': { country: 'BR', language: 'pt' },
  'Europe/Madrid': { country: 'ES', language: 'es' },
  'Europe/Paris': { country: 'FR', language: 'fr' },
  'Europe/Berlin': { country: 'DE', language: 'de' },
  'Europe/Vienna': { country: 'AT', language: 'de' },
  'Europe/Zurich': { country: 'CH', language: 'de' },
  'Europe/Rome': { country: 'IT', language: 'it' },
  'Europe/Lisbon': { country: 'PT', language: 'pt' },
  'Europe/Amsterdam': { country: 'NL', language: 'nl' },
  'Europe/Warsaw': { country: 'PL', language: 'pl' },
  'Europe/Moscow': { country: 'RU', language: 'ru' },
  'Europe/Kyiv': { country: 'UA', language: 'uk' },
  'Europe/Istanbul': { country: 'TR', language: 'tr' },
  'Europe/Stockholm': { country: 'SE', language: 'sv' },
  'Europe/Athens': { country: 'GR', language: 'el' },
  'Asia/Tokyo': { country: 'JP', language: 'ja' },
  'Asia/Seoul': { country: 'KR', language: 'ko' },
  'Asia/Shanghai': { country: 'CN', language: 'zh-CN' },
  'Asia/Chongqing': { country: 'CN', language: 'zh-CN' },
  'Asia/Chungking': { country: 'CN', language: 'zh-CN' },
  'Asia/Harbin': { country: 'CN', language: 'zh-CN' },
  'Asia/Urumqi': { country: 'CN', language: 'zh-CN' },
  'Asia/Kashgar': { country: 'CN', language: 'zh-CN' },
  'Asia/Taipei': { country: 'TW', language: 'zh-TW' },
  ROC: { country: 'TW', language: 'zh-TW' },
  'Asia/Hong_Kong': { country: 'HK', language: 'zh-TW' },
  'Asia/Macau': { country: 'MO', language: 'zh-TW' },
  'Asia/Macao': { country: 'MO', language: 'zh-TW' },
  'Asia/Singapore': { country: 'SG', language: 'en' },
  'Asia/Ho_Chi_Minh': { country: 'VN', language: 'vi' },
  'Asia/Saigon': { country: 'VN', language: 'vi' },
  'Asia/Manila': { country: 'PH', language: 'tl' },
  'Asia/Bangkok': { country: 'TH', language: 'th' },
  'Asia/Jakarta': { country: 'ID', language: 'id' },
  'Asia/Kolkata': { country: 'IN', language: 'hi' },
  'Asia/Calcutta': { country: 'IN', language: 'hi' },
  'Asia/Riyadh': { country: 'SA', language: 'ar' },
  'Asia/Dubai': { country: 'AE', language: 'ar' },
  'Africa/Cairo': { country: 'EG', language: 'ar' },
  'Asia/Jerusalem': { country: 'IL', language: 'he' },
};

export function inferClientLocaleFallback(): { countryCode: string | null; language: string } {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && TIMEZONE_TO_LOCALE[tz]) {
      return {
        countryCode: TIMEZONE_TO_LOCALE[tz].country,
        language: TIMEZONE_TO_LOCALE[tz].language,
      };
    }

    const navLang = (navigator.language || '').trim();
    if (navLang) {
      const norm = navLang.toLowerCase().replace(/_/g, '-');
      if (norm.startsWith('zh-hant') || /^zh-(tw|hk|mo)\b/.test(norm)) {
        return { countryCode: null, language: 'zh-TW' };
      }
      if (norm === 'zh-cn' || norm.startsWith('zh-hans') || /^zh-cn\b/.test(norm)) {
        return { countryCode: null, language: 'zh-CN' };
      }
      if (norm.startsWith('zh')) {
        return { countryCode: null, language: 'zh-TW' };
      }
      const base = norm.split('-')[0];
      if (/^[a-z]{2,3}$/.test(base)) {
        return { countryCode: null, language: base };
      }
    }
  } catch {
    // Ignore environment Intl issues
  }
  return { countryCode: null, language: 'en' };
}
