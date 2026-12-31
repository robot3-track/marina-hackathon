import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  POPULAR_LANGUAGES,
  buildLocalizedPath,
  inferClientLocaleFallback,
  isEnglishLanguage,
  isRtlLanguage,
  resolveCanonicalLangCode,
  resolveLanguageFromPath,
} from '../data/languages';

const PREF_STORAGE_KEY = 'mwsc_lang_pref';
const CACHE_STORAGE_KEY = 'mwsc_tr_cache_v3';
const PREBUILT_LOCALE_CODES = new Set(
  POPULAR_LANGUAGES.map((l) => l.code).filter((c) => c !== 'en')
);
const SKIP_TAGS = new Set([
  'SCRIPT',
  'STYLE',
  'NOSCRIPT',
  'CODE',
  'PRE',
  'CANVAS',
  'SVG',
  'TEXTAREA',
]);
const TRANSLATABLE_ATTRS = ['placeholder', 'aria-label', 'title'] as const;

interface LanguageContextValue {
  /** 'auto' or explicit language code/name */
  preference: string;
  /** Language prefix parsed from the current URL (e.g. 'zh-TW'), if any */
  urlLanguage: string | null;
  /** Resolved language code or name currently displayed */
  resolvedLanguage: string;
  /** Shareable localized path for the current page (e.g. '/zh-TW/schedule') */
  localizedPath: string;
  /** Detected country code (e.g. 'US', 'MX', 'TW') if known */
  detectedCountry: string | null;
  /** Detected language code for the user's location */
  detectedLanguage: string;
  isTranslating: boolean;
  translationError: string;
  setLanguage: (lang: string) => void;
  clearError: () => void;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function getInitialUrlLanguage(): string | null {
  if (typeof window === 'undefined') return null;
  const fromPath = resolveLanguageFromPath(window.location.pathname).urlLang;
  if (fromPath) return fromPath;
  const injected = (window as { __INITIAL_URL_LANG__?: unknown }).__INITIAL_URL_LANG__;
  return typeof injected === 'string' && injected.trim() ? injected.trim() : null;
}

function shouldSkipText(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 1000) return true;
  if (/^[\s0-9.,:;!?@#$%^&*()\-_+=[\]{}|\\/<>~`'""''·•—–]+$/.test(trimmed)) return true;
  if (/^MWSC-\d{4}-[A-Z0-9-]+$/i.test(trimmed)) return true;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return true;
  if (/^https?:\/\//i.test(trimmed)) return true;
  if (/^@[\w.-]+$/.test(trimmed)) return true;
  if (
    /^(MARINA(\s+HACKATHON)?|Hack Club(\s+Marina(\s+Chapter)?)?|STEM|Devpost|HCB|Instagram|hackathon\.marinahackclub\.com)$/i.test(
      trimmed
    )
  ) {
    return true;
  }
  return false;
}

function splitWhitespace(raw: string): { lead: string; core: string; trail: string } {
  const match = /^(\s*)([\s\S]*?)(\s*)$/.exec(raw);
  if (!match) return { lead: '', core: raw, trail: '' };
  return { lead: match[1], core: match[2], trail: match[3] };
}

function hasNoTranslateAncestor(node: Node | null): boolean {
  let curr: Node | null = node;
  while (curr && curr !== document.documentElement) {
    if (curr.nodeType === Node.ELEMENT_NODE) {
      const el = curr as Element;
      if (SKIP_TAGS.has(el.tagName) || el.hasAttribute('data-no-translate')) {
        return true;
      }
    }
    curr = curr.parentNode;
  }
  return false;
}

function readStoredCache(): Record<string, Record<string, string>> {
  try {
    const raw = localStorage.getItem(CACHE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeStoredCache(cache: Record<string, Record<string, string>>) {
  try {
    const keys = Object.keys(cache);
    if (keys.length > 6) {
      for (const oldKey of keys.slice(0, keys.length - 6)) {
        delete cache[oldKey];
      }
    }
    const serialized = JSON.stringify(cache);
    if (serialized.length < 400_000) {
      localStorage.setItem(CACHE_STORAGE_KEY, serialized);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [urlLanguage, setUrlLanguage] = useState<string | null>(getInitialUrlLanguage);
  const [preference, setPreference] = useState<string>(() => {
    const initialUrlLang = getInitialUrlLanguage();
    if (initialUrlLang) return initialUrlLang;
    try {
      return localStorage.getItem(PREF_STORAGE_KEY) || 'auto';
    } catch {
      return 'auto';
    }
  });
  const initialClientLocale = useMemo(() => inferClientLocaleFallback(), []);
  const [detectedCountry, setDetectedCountry] = useState<string | null>(
    initialClientLocale.countryCode
  );
  const [detectedLanguage, setDetectedLanguage] = useState<string>(
    initialClientLocale.language || 'en'
  );
  const [isTranslating, setIsTranslating] = useState(false);
  const [translationError, setTranslationError] = useState('');

  const cacheRef = useRef<Record<string, Record<string, string>>>(readStoredCache());
  const loadedBundlesRef = useRef<Set<string>>(new Set());
  const bundlePromisesRef = useRef<Record<string, Promise<void>>>({});
  const originalTextMap = useRef(new WeakMap<Text, string>());
  const appliedTextMap = useRef(new WeakMap<Text, string>());
  const originalAttrMap = useRef(new WeakMap<Element, Record<string, string>>());
  const appliedAttrMap = useRef(new WeakMap<Element, Record<string, string>>());
  const activeRunIdRef = useRef(0);
  const inFlightKeysRef = useRef(new Set<string>());
  const observerRef = useRef<MutationObserver | null>(null);
  const debounceTimerRef = useRef<number | null>(null);

  const resolvedLanguage = useMemo(() => {
    if (urlLanguage) return urlLanguage;
    if (preference && preference !== 'auto') return preference;
    return detectedLanguage || 'en';
  }, [urlLanguage, preference, detectedLanguage]);

  const localizedPath = useMemo(() => {
    if (typeof window === 'undefined') return '/';
    const { subPath } = resolveLanguageFromPath(window.location.pathname);
    const canonical =
      resolveCanonicalLangCode(resolvedLanguage) || resolvedLanguage.trim() || 'en';
    return buildLocalizedPath(subPath, canonical);
  }, [resolvedLanguage]);

  // Sync URL prefix on browser back/forward navigation
  useEffect(() => {
    const handlePopState = () => {
      const nextUrlLang = resolveLanguageFromPath(window.location.pathname).urlLang;
      setUrlLanguage(nextUrlLang);
      if (nextUrlLang) {
        setPreference(nextUrlLang);
      } else {
        try {
          setPreference(localStorage.getItem(PREF_STORAGE_KEY) || 'auto');
        } catch {
          setPreference('auto');
        }
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Detect user's location-based language in background (immediately seeded by client fallback)
  useEffect(() => {
    let cancelled = false;

    const detectLocationLanguage = async () => {
      try {
        const res = await fetch('/api/locale', { cache: 'no-store' });
        if (!res.ok) throw new Error('Locale lookup failed');
        const data = (await res.json()) as {
          countryCode?: string | null;
          language?: string;
          source?: string;
        };
        if (cancelled) return;

        if (data.source === 'geo' && data.language) {
          setDetectedCountry(data.countryCode ?? null);
          setDetectedLanguage(data.language);
          return;
        }

        if (initialClientLocale.language && initialClientLocale.language !== 'en') {
          setDetectedCountry(data.countryCode ?? initialClientLocale.countryCode);
          setDetectedLanguage(initialClientLocale.language);
          return;
        }

        setDetectedCountry(data.countryCode ?? initialClientLocale.countryCode);
        setDetectedLanguage(data.language || initialClientLocale.language || 'en');
      } catch {
        // Keep initial client fallback
      }
    };

    detectLocationLanguage();
    return () => {
      cancelled = true;
    };
  }, [initialClientLocale]);

  const setLanguage = useCallback((nextLang: string) => {
    const trimmed = nextLang.trim() || 'auto';
    setTranslationError('');

    if (trimmed === 'auto') {
      setUrlLanguage(null);
      setPreference('auto');
      try {
        localStorage.setItem(PREF_STORAGE_KEY, 'auto');
      } catch {
        // Ignore storage errors
      }
      if (typeof window !== 'undefined') {
        const { subPath } = resolveLanguageFromPath(window.location.pathname);
        const targetPath = buildLocalizedPath(subPath, null);
        if (window.location.pathname !== targetPath) {
          window.history.pushState(window.history.state, '', targetPath);
        }
      }
      return;
    }

    const canonical = resolveCanonicalLangCode(trimmed) || trimmed;
    setUrlLanguage(canonical);
    setPreference(canonical);
    try {
      localStorage.setItem(PREF_STORAGE_KEY, canonical);
    } catch {
      // Ignore storage errors
    }

    if (typeof window !== 'undefined') {
      const { subPath } = resolveLanguageFromPath(window.location.pathname);
      const targetPath = buildLocalizedPath(subPath, canonical);
      if (window.location.pathname !== targetPath) {
        window.history.pushState(window.history.state, '', targetPath);
      }
    }
  }, []);

  const clearError = useCallback(() => setTranslationError(''), []);

  const ensurePrebuiltLocaleLoaded = useCallback(async (targetLang: string) => {
    const canonical = resolveCanonicalLangCode(targetLang) || targetLang.trim();
    if (!PREBUILT_LOCALE_CODES.has(canonical)) return;

    const langKey = targetLang.trim().toLowerCase();
    const canonicalKey = canonical.toLowerCase();
    if (loadedBundlesRef.current.has(canonical)) return;

    if (!bundlePromisesRef.current[canonical]) {
      bundlePromisesRef.current[canonical] = (async () => {
        try {
          const res = await fetch(`/locales/${encodeURIComponent(canonical)}.json`, {
            cache: 'force-cache',
          });
          if (res.ok) {
            const entries = (await res.json()) as Record<string, string>;
            if (entries && typeof entries === 'object') {
              const targetCache = (cacheRef.current[langKey] ??= {});
              const canonicalCache = (cacheRef.current[canonicalKey] ??= {});
              Object.assign(targetCache, entries);
              if (canonicalKey !== langKey) {
                Object.assign(canonicalCache, entries);
              }
            }
          }
        } catch {
          // Non-fatal: falls back seamlessly to /api/translate
        } finally {
          loadedBundlesRef.current.add(canonical);
        }
      })();
    }

    await bundlePromisesRef.current[canonical];
  }, []);

  const collectAndApply = useCallback(
    async (targetLang: string, runId: number) => {
      if (typeof document === 'undefined' || !document.body) return;

      const englishMode = isEnglishLanguage(targetLang);
      const langKey = targetLang.trim().toLowerCase();

      if (!englishMode) {
        await ensurePrebuiltLocaleLoaded(targetLang);
        if (activeRunIdRef.current !== runId) return;
      }

      const langCache = (cacheRef.current[langKey] ??= {});

      const textNodes: Text[] = [];
      const attrElements: Element[] = [];
      const missingSet = new Set<string>();

      const walker = document.createTreeWalker(
        document.body,
        NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
        {
          acceptNode(node) {
            if (node.nodeType === Node.ELEMENT_NODE) {
              const el = node as Element;
              if (SKIP_TAGS.has(el.tagName) || el.hasAttribute('data-no-translate')) {
                return NodeFilter.FILTER_REJECT;
              }
              return NodeFilter.FILTER_ACCEPT;
            }
            return NodeFilter.FILTER_ACCEPT;
          },
        }
      );

      let current: Node | null = walker.currentNode;
      while (current) {
        if (current.nodeType === Node.TEXT_NODE) {
          const textNode = current as Text;
          if (!hasNoTranslateAncestor(textNode)) {
            const liveVal = textNode.nodeValue ?? '';
            if (!originalTextMap.current.has(textNode)) {
              originalTextMap.current.set(textNode, liveVal);
            } else {
              const lastApplied = appliedTextMap.current.get(textNode);
              const savedOrig = originalTextMap.current.get(textNode);
              if (lastApplied !== undefined && liveVal !== lastApplied && liveVal !== savedOrig) {
                originalTextMap.current.set(textNode, liveVal);
                appliedTextMap.current.delete(textNode);
              }
            }
            const orig = originalTextMap.current.get(textNode) ?? '';
            if (!shouldSkipText(orig)) {
              textNodes.push(textNode);
            }
          }
        } else if (current.nodeType === Node.ELEMENT_NODE) {
          const el = current as Element;
          let hasAnyAttr = false;
          for (const attr of TRANSLATABLE_ATTRS) {
            const val = el.getAttribute(attr);
            if (!val) continue;
            hasAnyAttr = true;
            let origAttrs = originalAttrMap.current.get(el);
            if (!origAttrs) {
              origAttrs = {};
              originalAttrMap.current.set(el, origAttrs);
            }
            const appliedAttrs = appliedAttrMap.current.get(el);
            if (origAttrs[attr] === undefined) {
              origAttrs[attr] = val;
            } else if (
              appliedAttrs?.[attr] !== undefined &&
              val !== appliedAttrs[attr] &&
              val !== origAttrs[attr]
            ) {
              origAttrs[attr] = val;
              delete appliedAttrs[attr];
            }
          }
          if (hasAnyAttr) {
            attrElements.push(el);
          }
        }
        current = walker.nextNode();
      }

      const applyKnownToDom = () => {
        for (const textNode of textNodes) {
          const orig = originalTextMap.current.get(textNode);
          if (orig === undefined) continue;

          if (englishMode) {
            if (textNode.nodeValue !== orig) {
              textNode.nodeValue = orig;
            }
            appliedTextMap.current.delete(textNode);
            continue;
          }

          const { lead, core, trail } = splitWhitespace(orig);
          const translatedCore = langCache[core];
          if (translatedCore) {
            const nextVal = `${lead}${translatedCore}${trail}`;
            if (textNode.nodeValue !== nextVal) {
              textNode.nodeValue = nextVal;
            }
            appliedTextMap.current.set(textNode, nextVal);
          } else if (!inFlightKeysRef.current.has(`${langKey}::${core}`)) {
            missingSet.add(core);
          }
        }

        for (const el of attrElements) {
          const origAttrs = originalAttrMap.current.get(el);
          if (!origAttrs) continue;
          let appliedAttrs = appliedAttrMap.current.get(el);
          if (!appliedAttrs && !englishMode) {
            appliedAttrs = {};
            appliedAttrMap.current.set(el, appliedAttrs);
          }

          for (const attr of TRANSLATABLE_ATTRS) {
            const origVal = origAttrs[attr];
            if (origVal === undefined) continue;

            if (englishMode) {
              if (el.getAttribute(attr) !== origVal) {
                el.setAttribute(attr, origVal);
              }
              if (appliedAttrs) delete appliedAttrs[attr];
              continue;
            }

            if (shouldSkipText(origVal)) continue;
            const { lead, core, trail } = splitWhitespace(origVal);
            const translatedCore = langCache[core];
            if (translatedCore) {
              const nextVal = `${lead}${translatedCore}${trail}`;
              if (el.getAttribute(attr) !== nextVal) {
                el.setAttribute(attr, nextVal);
              }
              if (appliedAttrs) appliedAttrs[attr] = nextVal;
            } else if (!inFlightKeysRef.current.has(`${langKey}::${core}`)) {
              missingSet.add(core);
            }
          }
        }

        if (observerRef.current) {
          observerRef.current.takeRecords();
        }
      };

      applyKnownToDom();
      if (englishMode || missingSet.size === 0) {
        return;
      }

      const missingList = Array.from(missingSet);
      for (const s of missingList) {
        inFlightKeysRef.current.add(`${langKey}::${s}`);
      }

      // Send all chunks in parallel, starting with a small above-the-fold batch so visible copy updates first
      const chunks: string[][] = [];
      if (missingList.length <= 45) {
        chunks.push(missingList);
      } else {
        chunks.push(missingList.slice(0, 24));
        for (let i = 24; i < missingList.length; i += 60) {
          chunks.push(missingList.slice(i, i + 60));
        }
      }

      setIsTranslating(true);
      try {
        await Promise.all(
          chunks.map(async (chunk) => {
            if (activeRunIdRef.current !== runId) return;

            const res = await fetch('/api/translate', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                targetLang,
                strings: chunk,
              }),
            });

            const data = (await res.json()) as {
              translations?: string[];
              error?: string;
            };

            if (!res.ok || !Array.isArray(data.translations)) {
              throw new Error(data.error || 'Unable to translate page.');
            }

            if (activeRunIdRef.current !== runId) return;

            chunk.forEach((origStr, idx) => {
              const tr = data.translations?.[idx];
              if (typeof tr === 'string' && tr.trim().length > 0) {
                langCache[origStr] = tr;
              }
            });
            applyKnownToDom();
          })
        );
        if (activeRunIdRef.current === runId) {
          writeStoredCache(cacheRef.current);
        }
      } catch (err) {
        if (activeRunIdRef.current === runId) {
          setTranslationError(
            err instanceof Error ? err.message : 'Unable to translate right now.'
          );
        }
      } finally {
        for (const s of missingList) {
          inFlightKeysRef.current.delete(`${langKey}::${s}`);
        }
        if (activeRunIdRef.current === runId) {
          setIsTranslating(false);
        }
      }
    },
    [ensurePrebuiltLocaleLoaded]
  );

  useEffect(() => {
    const runId = ++activeRunIdRef.current;
    const lang = resolvedLanguage;

    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang.split(' ')[0] || 'en';
      document.documentElement.dir = isRtlLanguage(lang) ? 'rtl' : 'ltr';

      if (typeof window !== 'undefined') {
        const canonicalHref = window.location.origin + window.location.pathname;
        const canonicalEl = document.querySelector('link[rel="canonical"]');
        if (canonicalEl) canonicalEl.setAttribute('href', canonicalHref);
        const ogUrlEl = document.querySelector('meta[property="og:url"]');
        if (ogUrlEl) ogUrlEl.setAttribute('content', canonicalHref);
      }
    }

    collectAndApply(lang, runId);

    if (isEnglishLanguage(lang)) {
      if (observerRef.current) {
        observerRef.current.disconnect();
        observerRef.current = null;
      }
      return;
    }

    const observer = new MutationObserver(() => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = window.setTimeout(() => {
        collectAndApply(lang, runId);
      }, 25);
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });
    observerRef.current = observer;

    return () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      observer.disconnect();
      if (observerRef.current === observer) {
        observerRef.current = null;
      }
    };
  }, [resolvedLanguage, collectAndApply]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      preference,
      urlLanguage,
      resolvedLanguage,
      localizedPath,
      detectedCountry,
      detectedLanguage,
      isTranslating,
      translationError,
      setLanguage,
      clearError,
    }),
    [
      preference,
      urlLanguage,
      resolvedLanguage,
      localizedPath,
      detectedCountry,
      detectedLanguage,
      isTranslating,
      translationError,
      setLanguage,
      clearError,
    ]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
