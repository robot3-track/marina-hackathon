import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import Icon from '@hackclub/icons';
import { HACKATHON_ASSETS, HACKATHON_URLS } from '../data/hackathonData';
import { LanguageSwitcher } from './LanguageSwitcher';

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  registerUrl?: string;
}

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', glyph: 'home' },
  { id: 'schedule', label: 'Schedule', glyph: 'event-check' },
  { id: 'prizes', label: 'Prizes', glyph: 'analytics' },
  { id: 'claim', label: 'Claim', glyph: 'docs' },
  { id: 'instagram', label: 'Instagram', glyph: 'instagram' },
] as const;

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  registerUrl = HACKATHON_URLS.devpost,
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleNavClick = (tab: string) => {
    setActiveTab(tab);
    setSidebarOpen(false);
  };

  useEffect(() => {
    if (!sidebarOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSidebarOpen(false);
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [sidebarOpen]);

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-white/90 backdrop-blur-md border-b border-[#dfe8f3]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          {/* Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleNavClick('overview')}
            className="flex items-center gap-2.5 text-left group focus-visible:ring-2 focus-visible:ring-[#4f73f6] focus-visible:outline-none cursor-pointer min-w-0 shrink-0"
            aria-label="Marina Winter STEM Challenge 2027 Home"
          >
            <img
              src={HACKATHON_ASSETS.clubLogo}
              alt="Hack Club Marina"
              className="w-8 h-8 object-contain group-hover:scale-105 transition-transform flex-shrink-0"
            />
            <span
              data-no-translate
              className="font-bold text-base sm:text-lg tracking-tight text-[#4f73f6] leading-none whitespace-nowrap"
            >
              MARINA <span className="text-[#ec3750]">HACKATHON</span>
            </span>
          </button>

          {/* Desktop Single-Line Navigation */}
          <nav aria-label="Main Navigation" className="hidden lg:flex items-center gap-6">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`relative py-1.5 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:ring-2 focus-visible:ring-[#4f73f6] focus-visible:outline-none ${
                    isActive
                      ? 'text-[#141926]'
                      : 'text-[#525d73] hover:text-[#141926]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-[#4f73f6]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden lg:flex items-center gap-2">
              <a
                href={HACKATHON_URLS.donate}
                target="_blank"
                rel="noopener noreferrer"
                className="mw-btn-donate !py-1.5 !px-3.5 text-sm whitespace-nowrap shrink-0"
              >
                Donate
              </a>

              <a
                href={registerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mw-btn-red !py-1.5 !px-3.5 text-sm whitespace-nowrap shrink-0"
              >
                Register
              </a>

              <LanguageSwitcher />

              <button
                type="button"
                onClick={() => handleNavClick('dev-portal')}
                className={`p-2 rounded-lg transition-colors cursor-pointer flex items-center justify-center focus-visible:ring-2 focus-visible:ring-[#4f73f6] focus-visible:outline-none ${
                  activeTab === 'dev-portal'
                    ? 'bg-[#4f73f6]/12 text-[#4f73f6]'
                    : 'text-[#525d73] hover:text-[#141926] hover:bg-[#eef4fb]'
                }`}
                title="Dev Portal"
                aria-label="Dev Portal"
              >
                <Icon glyph="private-outline" size={18} />
              </button>
            </div>

            <div className="lg:hidden">
              <LanguageSwitcher compact />
            </div>

            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#141926] hover:bg-[#eef4fb] transition-colors cursor-pointer flex items-center justify-center focus-visible:ring-2 focus-visible:ring-[#4f73f6] focus-visible:outline-none"
              aria-label="Open Navigation Menu"
              aria-expanded={sidebarOpen}
            >
              <Icon glyph="menu" size={22} />
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.div
              key="sidebar-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setSidebarOpen(false)}
              className="fixed inset-0 z-[60] bg-[#141926]/35 backdrop-blur-sm lg:hidden"
              aria-hidden="true"
            />

            <motion.aside
              key="sidebar-drawer"
              role="dialog"
              aria-modal="true"
              aria-label="Navigation menu"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 340, damping: 34 }}
              className="fixed inset-y-0 right-0 z-[70] w-72 max-w-[85vw] bg-white border-l border-[#dfe8f3] shadow-2xl flex flex-col lg:hidden"
            >
              <div className="px-5 py-4 border-b border-[#dfe8f3] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <img
                    src={HACKATHON_ASSETS.clubLogo}
                    alt="Hack Club Marina"
                    className="w-7 h-7 object-contain flex-shrink-0"
                  />
                  <span className="font-bold text-sm tracking-tight text-[#4f73f6] truncate">
                    MARINA <span className="text-[#ec3750]">HACKATHON</span>
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  aria-label="Close Navigation Menu"
                  className="p-1.5 rounded-lg text-[#525d73] hover:text-[#141926] hover:bg-[#eef4fb] transition-colors cursor-pointer"
                >
                  <Icon glyph="view-close" size={20} />
                </button>
              </div>

              <nav aria-label="Sidebar Navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
                {NAV_ITEMS.map((item) => {
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNavClick(item.id)}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#4f73f6] text-white'
                          : 'text-[#1f2a44] hover:bg-[#f4f9fd]'
                      }`}
                    >
                      <Icon glyph={item.glyph} size={18} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}

                <div className="pt-2 mt-2 border-t border-[#dfe8f3] space-y-1">
                  <button
                    type="button"
                    onClick={() => handleNavClick('verify')}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                      activeTab === 'verify'
                        ? 'bg-[#4f73f6] text-white'
                        : 'text-[#525d73] hover:bg-[#f4f9fd]'
                    }`}
                  >
                    <Icon glyph="checkmark" size={18} />
                    <span>Verify ID</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavClick('dev-portal')}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                      activeTab === 'dev-portal'
                        ? 'bg-[#4f73f6] text-white'
                        : 'text-[#525d73] hover:bg-[#f4f9fd]'
                    }`}
                  >
                    <Icon glyph="private-outline" size={18} />
                    <span>Dev Portal</span>
                  </button>
                </div>
              </nav>

              <div className="p-4 border-t border-[#dfe8f3] space-y-2">
                <a
                  href={registerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full mw-btn-red text-sm"
                >
                  <span>Register</span>
                  <Icon glyph="external" size={15} />
                </a>
                <a
                  href={HACKATHON_URLS.donate}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full mw-btn-donate text-sm"
                >
                  Donate
                </a>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
};
