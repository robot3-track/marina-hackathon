import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Globe, Loader2, MapPin, Search, X } from 'lucide-react';
import {
  POPULAR_LANGUAGES,
  getLanguageDisplayName,
  getShortLanguageBadge,
  resolveCanonicalLangCode,
} from '../data/languages';
import { useLanguage } from '../context/LanguageContext';

interface LanguageSwitcherProps {
  compact?: boolean;
}

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({ compact = false }) => {
  const {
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
  } = useLanguage();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const filteredLanguages = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return POPULAR_LANGUAGES;
    return POPULAR_LANGUAGES.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.nativeName.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q)
    );
  }, [query]);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleSelect = (codeOrName: string) => {
    setLanguage(codeOrName);
    setQuery('');
    setOpen(false);
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = query.trim();
    if (!cleaned) return;
    handleSelect(cleaned);
  };

  const handleCopyShareLink = async () => {
    if (typeof window === 'undefined') return;
    const shareUrl = `${window.location.origin}${localizedPath}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const activeBadge = getShortLanguageBadge(resolvedLanguage);
  const detectedLabel = detectedCountry
    ? `${detectedCountry} · ${getLanguageDisplayName(detectedLanguage)}`
    : getLanguageDisplayName(detectedLanguage);
  const isAutoMode = preference === 'auto' && !urlLanguage;
  const activeCanonical = (resolveCanonicalLangCode(resolvedLanguage) || resolvedLanguage).toLowerCase();

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          clearError();
          setOpen((prev) => !prev);
        }}
        aria-label="Change language"
        aria-expanded={open}
        title="Change language"
        data-no-translate
        className={`inline-flex items-center gap-1.5 rounded-lg border transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-[#4f73f6] focus-visible:outline-none ${
          open
            ? 'border-[#4f73f6] bg-[#eef4ff] text-[#4f73f6]'
            : 'border-[#dfe8f3] bg-white text-[#525d73] hover:text-[#141926] hover:bg-[#f4f9fd]'
        } ${compact ? 'px-2 py-1.5 text-xs' : 'px-2.5 py-1.5 text-xs font-semibold'}`}
      >
        {isTranslating ? (
          <Loader2 className="w-4 h-4 animate-spin text-[#4f73f6]" />
        ) : (
          <Globe className="w-4 h-4 text-[#4f73f6]" />
        )}
        <span className="font-bold tracking-tight text-[#141926]">{activeBadge}</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Language selector"
          data-no-translate
          className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-[#cfe0f5] bg-white shadow-xl z-[80] overflow-hidden"
        >
          <div className="px-4 py-3 border-b border-[#e6edf6] flex items-center justify-between gap-2 bg-[#f8fbff]">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#4f73f6]" />
              <span className="text-sm font-bold text-[#141926]">Language</span>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close language menu"
              className="p-1 rounded-md text-[#525d73] hover:text-[#141926] hover:bg-[#eef4fb] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-3 space-y-3">
            {/* Auto Location Option */}
            <button
              type="button"
              onClick={() => handleSelect('auto')}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                isAutoMode
                  ? 'border-[#4f73f6] bg-[#eef4ff] text-[#141926]'
                  : 'border-[#e6edf6] hover:bg-[#f4f9fd] text-[#141926]'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <MapPin className="w-4 h-4 text-[#4f73f6] flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-bold leading-tight">Auto (Location)</p>
                  <p className="text-[11px] text-[#525d73] truncate">{detectedLabel}</p>
                </div>
              </div>
              {isAutoMode && <Check className="w-4 h-4 text-[#4f73f6] flex-shrink-0" />}
            </button>

            {/* Search or Any Custom Language */}
            <form onSubmit={handleCustomSubmit} className="flex items-center gap-1.5">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-[#7c89a0] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Any language (e.g. Tagalog, Swahili)"
                  aria-label="Search or enter any language"
                  className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-[#f6fafe] border border-[#cfdced] text-xs text-[#141926] placeholder-[#8996ab] focus:outline-none focus:border-[#4f73f6] focus:bg-white"
                />
              </div>
              {query.trim().length > 0 && (
                <button
                  type="submit"
                  className="px-2.5 py-1.5 rounded-lg bg-[#4f73f6] text-white text-xs font-bold hover:bg-[#3b5ee6] cursor-pointer whitespace-nowrap"
                >
                  Go
                </button>
              )}
            </form>

            {translationError && (
              <p className="text-[11px] text-[#c21e36] bg-[#fff4f6] border border-[#f5bcc4] rounded-lg px-2.5 py-1.5">
                {translationError}
              </p>
            )}

            {/* Popular Languages Grid */}
            <div className="max-h-52 overflow-y-auto grid grid-cols-2 gap-1.5 pr-0.5">
              {filteredLanguages.map((item) => {
                const isActive =
                  !isAutoMode && activeCanonical === item.code.toLowerCase();
                return (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => handleSelect(item.code)}
                    className={`flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-lg text-left border transition-colors cursor-pointer ${
                      isActive
                        ? 'border-[#4f73f6] bg-[#eef4ff]'
                        : 'border-transparent hover:border-[#dfe8f3] hover:bg-[#f6fafe]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#141926] truncate">
                        {item.nativeName}
                      </p>
                      <p className="text-[10px] text-[#525d73] truncate">{item.name}</p>
                    </div>
                    {isActive && <Check className="w-3.5 h-3.5 text-[#4f73f6] flex-shrink-0" />}
                  </button>
                );
              })}

              {filteredLanguages.length === 0 && query.trim().length > 0 && (
                <button
                  type="button"
                  onClick={() => handleSelect(query.trim())}
                  className="col-span-2 px-3 py-2 rounded-lg border border-dashed border-[#4f73f6] bg-[#f4f9fd] text-xs font-semibold text-[#4f73f6] hover:bg-[#eef4ff] text-center cursor-pointer"
                >
                  Translate site to "{query.trim()}"
                </button>
              )}
            </div>

            {/* Shareable Language URL Copy */}
            <div className="pt-2 border-t border-[#e6edf6] flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono text-[#525d73] truncate">
                {localizedPath}
              </span>
              <button
                type="button"
                onClick={handleCopyShareLink}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold text-[#4f73f6] bg-[#eef4ff] hover:bg-[#dfeaff] transition-colors cursor-pointer whitespace-nowrap"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-3 h-3 text-[#147a5c]" />
                    <span className="text-[#147a5c]">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Copy link</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
