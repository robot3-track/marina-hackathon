import React, { useState } from 'react';
import Icon from '@hackclub/icons';
import { Award, Check, Copy, Mail, Trophy } from 'lucide-react';
import {
  HACKATHON_URLS,
  JUDGING_CRITERIA,
  PRIZES,
  SUBMISSION_REQUIREMENTS,
} from '../data/hackathonData';
import { LiveHackathonData } from '../types';
import { ScrollReveal } from './ScrollReveal';

interface HackathonPrizesSectionProps {
  setActiveTab?: (tab: string) => void;
  hackathon: LiveHackathonData;
}

export const HackathonPrizesSection: React.FC<HackathonPrizesSectionProps> = ({
  setActiveTab,
  hackathon,
}) => {
  const [copiedEmail, setCopiedEmail] = useState(false);

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(HACKATHON_URLS.email);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  return (
    <section id="prizes" className="relative py-14 sm:py-18 border-t border-[#e6edf6]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
        {/* Submission Requirements */}
        <div className="space-y-5">
          <ScrollReveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-[#4f73f6]">
                Requirements
              </p>
              <h2 className="mw-section-title text-[#141926]">
                What to submit
              </h2>
            </div>
            <p className="font-mono tabular-nums text-xs sm:text-sm font-semibold text-[#ec3750]">
              Due March 20, 2027 · 11:59 PM PST
            </p>
          </ScrollReveal>

          <div className="divide-y divide-[#e6edf6] border-t border-b border-[#e6edf6]">
            {SUBMISSION_REQUIREMENTS.map((req, idx) => (
              <ScrollReveal key={req.number} delay={idx * 55}>
                <div className="py-3.5 grid grid-cols-12 gap-3 items-baseline">
                  <span className="col-span-2 sm:col-span-1 font-mono tabular-nums text-xs font-bold text-[#4f73f6]">
                    0{req.number}
                  </span>
                  <h3 className="col-span-10 md:col-span-4 text-sm sm:text-base font-bold text-[#141926]">
                    {req.title}
                  </h3>
                  <p className="col-span-10 col-start-3 sm:col-span-11 sm:col-start-2 md:col-span-7 md:col-start-auto text-sm text-[#525d73] leading-relaxed">
                    {req.description}
                  </p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>

        {/* Prizes */}
        <div className="space-y-5">
          <ScrollReveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-[#e0b800]">
                Prizes
              </p>
              <h2 className="mw-section-title text-[#141926]">
                {`${hackathon.prizeAmount}+ in prizes & certificates`}
              </h2>
            </div>

            {setActiveTab && (
              <button
                type="button"
                onClick={() => setActiveTab('claim')}
                className="self-start sm:self-auto text-sm font-semibold text-[#4f73f6] hover:underline cursor-pointer whitespace-nowrap"
              >
                Claim certificate
              </button>
            )}
          </ScrollReveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
            {PRIZES.map((prize, idx) => (
              <ScrollReveal key={prize.tier} delay={idx * 85} className="h-full">
                <div
                  className={`h-full rounded-xl border p-5 sm:p-6 space-y-2.5 ${
                    prize.featured
                      ? 'border-[#e8c635] bg-[#fffbeb]'
                      : 'border-[#dfe8f3] bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    {prize.featured ? (
                      <Trophy className="w-5 h-5 text-[#c99b00]" />
                    ) : (
                      <Award className="w-5 h-5 text-[#4f73f6]" />
                    )}
                    <span className="font-mono tabular-nums text-xs text-[#69758a]">
                      {prize.winners}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-[#141926]">{prize.tier}</h3>
                  <p className="text-xl font-bold text-[#141926] tabular-nums">
                    {prize.featured ? `${hackathon.prizeAmount} eAmazon Giftcard` : prize.reward}
                  </p>
                  <p className="text-sm text-[#525d73] leading-relaxed">{prize.detail}</p>
                </div>
              </ScrollReveal>
            ))}
          </div>

          <ScrollReveal delay={120} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm text-[#525d73] pt-1">
            <span>Check our Devpost page for sponsor bonuses and updates.</span>
            <span className="font-mono tabular-nums text-[#141926] font-medium">
              Devpost: X Hackathons lvl 23 · Hackathon Winner lvl 6
            </span>
          </ScrollReveal>
        </div>

        {/* Judge & Criteria */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start pt-6 border-t border-[#e6edf6]">
          <ScrollReveal className="lg:col-span-4 space-y-5">
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-[#4f73f6]">
                Judge
              </p>
              <h2 data-no-translate className="mw-headline text-[#141926]">Yohan Chang</h2>
              <p className="text-sm text-[#525d73]">
                Cognita Solutions × Hack Club Marina Chapter President
              </p>
            </div>

            <div className="space-y-2 pt-3 border-t border-[#e6edf6] text-sm">
              <p className="text-xs font-bold uppercase tracking-wider text-[#69758a]">
                Contact
              </p>
              <div className="flex items-center gap-2 flex-wrap">
                <Mail className="w-4 h-4 text-[#4f73f6] flex-shrink-0" />
                <a
                  href={`mailto:${HACKATHON_URLS.email}`}
                  className="font-mono text-[#141926] hover:text-[#4f73f6] break-all"
                >
                  {HACKATHON_URLS.email}
                </a>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#525d73] hover:text-[#141926] cursor-pointer"
                  aria-label="Copy organizer email"
                >
                  {copiedEmail ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#147a5c]" />
                      <span className="text-[#147a5c]">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <a
                href={HACKATHON_URLS.website}
                target="_blank"
                rel="noopener noreferrer"
                data-no-translate
                className="block text-[#525d73] hover:text-[#4f73f6] underline decoration-[#cfdced] underline-offset-4 w-fit"
              >
                hackathon.marinahackclub.com
              </a>
              <a
                href={hackathon.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[#ec3750] font-semibold hover:underline w-fit"
              >
                <span>Devpost page</span>
                <Icon glyph="external" size={14} />
              </a>
            </div>
          </ScrollReveal>

          <div className="lg:col-span-8 space-y-4">
            <ScrollReveal className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-[#ec3750]">
                Judging Criteria
              </p>
              <h2 className="mw-headline text-[#141926]">How projects are scored</h2>
            </ScrollReveal>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {JUDGING_CRITERIA.map((criterion, idx) => (
                <ScrollReveal key={criterion.title} delay={idx * 75} className="h-full">
                  <div className="h-full rounded-xl border border-[#dfe8f3] bg-white p-5 space-y-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-sm sm:text-base font-bold text-[#141926]">
                        {criterion.title}
                      </h3>
                      <span className="font-mono tabular-nums text-sm font-bold text-[#4f73f6] flex-shrink-0">
                        {criterion.weight}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#e8f0fa] overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${criterion.weight}%`, backgroundColor: criterion.color }}
                      />
                    </div>
                    <p className="text-xs sm:text-sm text-[#525d73] leading-relaxed">
                      {criterion.description}
                    </p>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
