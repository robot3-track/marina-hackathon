import React from 'react';
import { HackathonPartner } from '../types';
import { ScrollReveal } from './ScrollReveal';

interface PartnersSectionProps {
  partners: HackathonPartner[];
}

function safeHref(url: string): string {
  if (!url) return '#';
  if (url.startsWith('/')) return url;
  return /^https?:\/\//i.test(url) ? url : '#';
}

export const PartnersSection: React.FC<PartnersSectionProps> = ({ partners }) => {
  if (!partners || partners.length === 0) return null;

  return (
    <section
      id="partners"
      className="relative py-12 sm:py-16 border-t border-[#e6edf6]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <ScrollReveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div className="space-y-1">
            <p className="text-xs font-bold uppercase tracking-wider text-[#4f73f6]">
              Partners
            </p>
            <h2 className="mw-section-title text-[#141926]">
              Hosted &amp; supported by
            </h2>
          </div>
          <p className="text-sm text-[#525d73]">
            Organizations making the challenge possible.
          </p>
        </ScrollReveal>

        <div className="flex flex-wrap justify-center gap-4">
          {partners.map((partner, idx) => {
            const safeLogo = partner.logoUrl ? safeHref(partner.logoUrl) : '';
            return (
              <ScrollReveal
                key={partner.id}
                delay={idx * 70}
                className="w-full sm:w-[calc(50%-0.5rem)] lg:w-[calc(33.333%-0.7rem)]"
              >
                <a
                  href={safeHref(partner.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group h-full rounded-xl border border-[#dfe8f3] bg-white p-5 flex items-center gap-3.5 hover:border-[#9eb9eb] hover:bg-[#f8fbff] transition-colors"
                >
                  {safeLogo && safeLogo !== '#' ? (
                    <div className="w-11 h-11 rounded-lg border border-[#e6edf6] bg-[#f7fbff] p-1 flex items-center justify-center flex-shrink-0 overflow-hidden">
                      <img
                        src={safeLogo}
                        alt={partner.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain"
                      />
                    </div>
                  ) : (
                    <div className="w-11 h-11 rounded-lg bg-[#eef4fd] text-[#4f73f6] font-bold text-base flex items-center justify-center flex-shrink-0">
                      {partner.name.slice(0, 1).toUpperCase()}
                    </div>
                  )}

                  <div className="min-w-0">
                    <p
                      data-no-translate
                      className="font-bold text-sm text-[#141926] group-hover:text-[#4f73f6] transition-colors truncate"
                    >
                      {partner.name}
                    </p>
                    <p className="text-xs text-[#525d73] truncate">{partner.role}</p>
                  </div>
                </a>
              </ScrollReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
};
