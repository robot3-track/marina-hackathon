import React from 'react';
import Icon from '@hackclub/icons';
import {
  ELIGIBILITY_POINTS,
  EVENT_SCHEDULE,
  FOCUS_AREAS,
  WHY_PARTICIPATE,
} from '../data/hackathonData';
import { LiveHackathonData } from '../types';
import { ScrollReveal } from './ScrollReveal';

interface HackathonDetailsSectionProps {
  hackathon: LiveHackathonData;
}

export const HackathonDetailsSection: React.FC<HackathonDetailsSectionProps> = ({
  hackathon,
}) => {
  return (
    <>
      {/* About & Tracks */}
      <section className="relative py-14 sm:py-18 border-t border-[#e6edf6]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <ScrollReveal className="lg:col-span-5 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-[#4f73f6]">
                About
              </p>
              <h2 className="mw-section-title text-[#141926]">
                Turn classroom STEM into shipped projects.
              </h2>
              <p className="text-sm sm:text-base text-[#525d73] leading-relaxed">
                An online, open-ended STEM hackathon hosted by {hackathon.organizationName} in Huntington Beach, California. Pick a real problem and ship a working prototype.
              </p>
              {hackathon.themes.length > 0 && (
                <p className="text-xs font-mono text-[#4f73f6] pt-1">
                  {hackathon.themes.join(' · ')}
                </p>
              )}
            </ScrollReveal>

            <div className="lg:col-span-7 divide-y divide-[#e6edf6] border-t border-b border-[#e6edf6]">
              {WHY_PARTICIPATE.map((item, idx) => (
                <ScrollReveal key={item.index} delay={idx * 70}>
                  <div className="py-4 grid grid-cols-12 gap-3 items-baseline">
                    <span className="col-span-2 sm:col-span-1 font-mono tabular-nums text-xs font-bold text-[#4f73f6]">
                      {item.index}
                    </span>
                    <div className="col-span-10 sm:col-span-11 space-y-0.5">
                      <h3 className="text-base font-bold text-[#141926]">{item.title}</h3>
                      <p className="text-sm text-[#525d73] leading-relaxed">{item.description}</p>
                    </div>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </div>

          <div className="space-y-5">
            <ScrollReveal className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-[#e0b800]">
                Focus Areas
              </p>
              <h2 className="mw-headline sm:text-2xl text-[#141926]">
                Optional inspiration tracks
              </h2>
            </ScrollReveal>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {FOCUS_AREAS.map((track, idx) => (
                <ScrollReveal key={track.title} delay={idx * 75} className="h-full">
                  <div className="h-full rounded-xl border border-[#dfe8f3] bg-white p-5 space-y-1.5">
                    <h3 className="text-base font-bold text-[#141926]">{track.title}</h3>
                    <p className="text-sm text-[#525d73] leading-relaxed">{track.description}</p>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Schedule & Eligibility */}
      <section
        id="schedule"
        className="relative py-14 sm:py-18 border-t border-[#e6edf6] bg-[#f7fbff]/80"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-7 space-y-4">
            <ScrollReveal className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-[#4f73f6]">
                All Times PST
              </p>
              <h2 className="mw-section-title text-[#141926]">Schedule</h2>
            </ScrollReveal>

            <div className="divide-y divide-[#dfe8f3] border-t border-b border-[#dfe8f3]">
              {EVENT_SCHEDULE.map((item, idx) => (
                <ScrollReveal key={item.title} delay={idx * 55}>
                  <div className="py-3.5 flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-6">
                    <div className="sm:w-44 flex-shrink-0 font-mono tabular-nums">
                      <p className="text-sm font-bold text-[#4f73f6]">{item.date}</p>
                      <p className="text-xs text-[#69758a]">{item.time}</p>
                    </div>
                    <div className="flex-1">
                      <h3 className="text-sm sm:text-base font-bold text-[#141926]">{item.title}</h3>
                      <p className="text-sm text-[#525d73]">{item.note}</p>
                    </div>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </div>

          <ScrollReveal delay={90} className="lg:col-span-5 space-y-4">
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-[#ec3750]">
                Eligibility
              </p>
              <h2 className="mw-headline sm:text-2xl text-[#141926]">
                Who can join
              </h2>
            </div>

            <ul className="space-y-2.5 text-sm text-[#455066] leading-relaxed">
              {ELIGIBILITY_POINTS.map((point) => (
                <li key={point} className="flex items-start gap-2">
                  <span aria-hidden="true" className="text-[#4f73f6] font-bold">·</span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap gap-2.5 pt-2">
              <a
                href={hackathon.rulesUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mw-btn-outline text-sm whitespace-nowrap"
              >
                <span>Full Rules</span>
                <Icon glyph="external" size={14} />
              </a>
              <a
                href={hackathon.participantsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mw-btn-outline text-sm whitespace-nowrap"
              >
                <span>Find Teammates</span>
                <Icon glyph="external" size={14} />
              </a>
            </div>
          </ScrollReveal>
        </div>
      </section>
    </>
  );
};
