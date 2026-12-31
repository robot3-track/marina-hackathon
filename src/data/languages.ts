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
  { code: 'zh-CN', name: 'Chinese (Simplified)', nativeName: '简体中文', shortLabel: '简中' },
  { code: 'zh-TW', name: 'Chinese (Traditional)', nativeName: '繁體中文', shortLabel: '繁中' },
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
  const matched = POPULAR_LANGUAGES.find(
    (item) =>
      item.code.toLowerCase() === lang.toLowerCase() ||
      item.name.toLowerCase() === lang.toLowerCase()
  );
  if (matched) return matched.shortLabel;
  const cleaned = lang.replace(/[^a-zA-Z\u00C0-\u024F]/g, '').slice(0, 3).toUpperCase();
  return cleaned || 'LANG';
}

export function getLanguageDisplayName(lang: string): string {
  const matched = POPULAR_LANGUAGES.find(
    (item) =>
      item.code.toLowerCase() === lang.toLowerCase() ||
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
