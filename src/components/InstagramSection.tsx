import React from 'react';
import Icon from '@hackclub/icons';
import { HACKATHON_URLS } from '../data/hackathonData';
import { ScrollReveal } from './ScrollReveal';

export const InstagramSection: React.FC = () => {
  return (
    <section
      id="instagram"
      className="relative py-12 sm:py-16 border-t border-[#e6edf6]"
    >
      <ScrollReveal className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1.5 max-w-xl">
          <h2 className="mw-section-title text-[#141926]">
            Follow <span data-no-translate className="text-[#ec3750]">@hackclub.marina</span>
          </h2>
          <p className="text-sm sm:text-base text-[#525d73]">
            Reminders, check-ins, and winner highlights on Instagram.
          </p>
        </div>

        <a
          href={HACKATHON_URLS.instagram}
          target="_blank"
          rel="noopener noreferrer"
          className="mw-btn-red whitespace-nowrap self-start md:self-auto"
        >
          <Icon glyph="instagram" size={18} />
          <span>Open Instagram</span>
          <Icon glyph="external" size={14} />
        </a>
      </ScrollReveal>
    </section>
  );
};
