import React from 'react';
import { HACKATHON_URLS } from '../data/hackathonData';
import { ScrollReveal } from './ScrollReveal';

interface FooterProps {
  setActiveTab?: (tab: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ setActiveTab }) => {
  const navLinks = [
    { id: 'overview', label: 'Overview' },
    { id: 'schedule', label: 'Schedule & Rules' },
    { id: 'prizes', label: 'Prizes & Criteria' },
    { id: 'claim', label: 'Claim Certificate' },
    { id: 'verify', label: 'Verify ID' },
  ];

  return (
    <footer className="relative z-10 bg-[#f4f9fd] text-[#141926] border-t border-[#dfe8f3] py-10 sm:py-12">
      <ScrollReveal className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 items-start">
          {/* Brand (original footer structure & sponsorship text) */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <img
                src="/hackclub-marina-logo.png"
                alt="Hack Club Marina Logo"
                className="w-8 h-8 object-contain flex-shrink-0"
              />
              <span data-no-translate className="font-bold text-base tracking-tight text-[#141926]">
                HACK CLUB <span className="text-[#ec3750]">MARINA</span>
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#525d73] leading-relaxed max-w-xs">
              Marina High School · Room 252 · Mondays at Lunch. Fiscally sponsored by The Hack Foundation (EIN: 81-2908499).
            </p>
          </div>

          {/* Pages */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#69758a]">
              Pages
            </h4>
            <ul className="space-y-1.5 text-sm text-[#455066]">
              {navLinks.map((link) => (
                <li key={link.id}>
                  {setActiveTab ? (
                    <button
                      type="button"
                      onClick={() => setActiveTab(link.id)}
                      className="hover:text-[#4f73f6] transition-colors cursor-pointer"
                    >
                      {link.label}
                    </button>
                  ) : (
                    <a href={`#${link.id}`} className="hover:text-[#4f73f6] transition-colors">
                      {link.label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* Connect */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#69758a]">
              Connect
            </h4>
            <ul className="space-y-1.5 text-sm text-[#455066]">
              <li>
                <a
                  href={`mailto:${HACKATHON_URLS.email}`}
                  className="hover:text-[#4f73f6] transition-colors break-all"
                >
                  {HACKATHON_URLS.email}
                </a>
              </li>
              <li>
                <a
                  href={HACKATHON_URLS.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#ec3750] transition-colors"
                >
                  Instagram (@hackclub.marina)
                </a>
              </li>
              <li>
                <a
                  href={HACKATHON_URLS.donate}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#b88f00] hover:underline font-bold"
                >
                  Donate via HCB
                </a>
              </li>
              <li>
                <a
                  href={HACKATHON_URLS.hackclubHq}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#4f73f6] transition-colors"
                >
                  Hack Club HQ
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="pt-6 border-t border-[#dfe8f3] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#69758a]">
          <p>© {new Date().getFullYear()} Hack Club Marina</p>
          {setActiveTab && (
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setActiveTab('dev-portal')}
                className="hover:text-[#141926] transition-colors cursor-pointer"
              >
                Dev Portal
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('not-found')}
                className="hover:text-[#141926] transition-colors cursor-pointer"
              >
                404 Page
              </button>
            </div>
          )}
        </div>
      </ScrollReveal>
    </footer>
  );
};
