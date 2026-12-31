import React from 'react';
import { motion } from 'motion/react';
import Icon from '@hackclub/icons';
import { HACKATHON_ASSETS } from '../data/hackathonData';
import { LiveHackathonData } from '../types';

interface HeroProps {
  setActiveTab: (tab: string) => void;
  hackathon: LiveHackathonData;
}

export const Hero: React.FC<HeroProps> = ({ setActiveTab, hackathon }) => {
  const statusLabel = hackathon.winnersAnnounced
    ? 'Winners Announced'
    : hackathon.timeLeft || (hackathon.openState === 'open' ? 'Open' : 'Upcoming');

  return (
    <section id="overview" className="relative py-12 sm:py-16 lg:py-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Event Mark Hero Copy */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6 space-y-5"
          >
            <h1 className="mw-hero-title text-[#4f73f6]">
              Marina Winter STEM{' '}
              <span className="text-[#e0b800]">Challenge 2027</span>
            </h1>

            <p className="text-base sm:text-lg text-[#455066] leading-relaxed max-w-lg">
              Build an open-ended software, data, or engineering project solving a real-world problem in sustainability, health, or civic systems.
            </p>

            {/* Live-synced Devpost metadata (unboxed clean text) */}
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm font-mono tabular-nums text-[#525d73]">
              <span className="font-semibold text-[#141926]">{hackathon.submissionPeriod}</span>
              <span aria-hidden="true">·</span>
              <span>{`${hackathon.prizeAmount} cash`}</span>
              <span aria-hidden="true">·</span>
              <span>{hackathon.registrationsCount} participants</span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[#4f73f6]">{statusLabel}</span>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href={hackathon.url}
                target="_blank"
                rel="noopener noreferrer"
                className="mw-btn-red whitespace-nowrap"
              >
                <span>Register on Devpost</span>
                <Icon glyph="external" size={15} />
              </a>

              <button
                type="button"
                onClick={() => setActiveTab('claim')}
                className="mw-btn-outline whitespace-nowrap"
              >
                Claim Certificate
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-2 text-sm text-[#525d73]">
              <a
                href={hackathon.participantsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#4f73f6] underline decoration-[#cfdced] underline-offset-4 transition-colors"
              >
                Find teammates
              </a>
              <a
                href={hackathon.rulesUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#4f73f6] underline decoration-[#cfdced] underline-offset-4 transition-colors"
              >
                Rules
              </a>
              <a
                href="#schedule"
                className="hover:text-[#4f73f6] underline decoration-[#cfdced] underline-offset-4 transition-colors"
              >
                Schedule
              </a>
            </div>
          </motion.div>

          {/* Clean embedded muted looping video — no controls, no banners */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6"
          >
            <div className="overflow-hidden rounded-2xl border border-[#dfe8f3] bg-white shadow-lg aspect-video">
              <video
                src={HACKATHON_ASSETS.promoVideo}
                autoPlay
                muted
                loop
                playsInline
                preload="auto"
                aria-label="Marina Winter STEM Challenge 2027 video"
                className="w-full h-full object-cover block pointer-events-none"
              />
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
