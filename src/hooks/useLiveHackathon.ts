import { useEffect, useState } from 'react';
import { HackathonPartner, LiveHackathonData } from '../types';
import { HACKATHON_URLS } from '../data/hackathonData';
import { loadPublicPartners } from '../services/certificateStore';

export const DEFAULT_PARTNERS: HackathonPartner[] = [
  {
    id: 'partner-hackclub-marina',
    name: 'Hack Club Marina',
    role: 'Host Chapter',
    url: HACKATHON_URLS.instagram,
    logoUrl: '/hackclub-marina-logo.png',
  },
  {
    id: 'partner-cognita-solutions',
    name: 'Cognita Solutions',
    role: 'Partner',
    url: HACKATHON_URLS.devpost,
    logoUrl: '/assets/aistudio/9e9c4097b_logo__1__e1056cda.png',
  },
  {
    id: 'partner-hbhs-build-club',
    name: 'HBHS Build Club',
    role: 'Partner Club',
    url: 'https://hbhsbuildclub.com',
    logoUrl: '/hbhs-build-club-logo.svg',
  },
  {
    id: 'partner-hack-foundation',
    name: 'Hack Club Bank (HCB)',
    role: 'Fiscal Sponsor',
    url: HACKATHON_URLS.donate,
    logoUrl: '/hcb-dark.svg',
  },
  {
    id: 'partner-devpost',
    name: 'Devpost',
    role: 'Submission Platform',
    url: HACKATHON_URLS.devpost,
    logoUrl: '/devpost.svg',
  },
];

export const DEFAULT_LIVE_HACKATHON: LiveHackathonData = {
  live: false,
  syncedAt: '',
  id: 32506,
  title: 'Marina Winter STEM Challenge 2027',
  location: 'Online',
  openState: 'upcoming',
  timeLeft: 'Upcoming',
  submissionPeriod: 'Jan 01 - Mar 20, 2027',
  themes: ['Beginner Friendly', 'Design', 'Open Ended'],
  prizeAmount: '$25',
  prizesCounts: { cash: 1, other: 2 },
  registrationsCount: 0,
  organizationName: 'Hack Club Marina Chapter',
  winnersAnnounced: false,
  url: HACKATHON_URLS.devpost,
  rulesUrl: HACKATHON_URLS.devpostRules,
  participantsUrl: HACKATHON_URLS.devpostParticipants,
  startSubmissionUrl: `${HACKATHON_URLS.devpost}challenges/start_a_submission`,
  galleryUrl: `${HACKATHON_URLS.devpost}project-gallery`,
  thumbnailUrl: '',
  partners: DEFAULT_PARTNERS,
};

export function useLiveHackathon() {
  const [data, setData] = useState<LiveHackathonData>(DEFAULT_LIVE_HACKATHON);

  useEffect(() => {
    let active = true;
    let firestorePartnersLoaded = false;

    const loadPartnersFromFirebase = async () => {
      try {
        const fbPartners = await loadPublicPartners();
        if (!active || fbPartners.length === 0) return;
        firestorePartnersLoaded = true;
        setData((prev) => ({ ...prev, partners: fbPartners }));
      } catch {
        // Keep baseline/API partners seamlessly if unavailable
      }
    };

    const load = async () => {
      try {
        const res = await fetch('/api/hackathon/live');
        if (!res.ok) return;
        const json = (await res.json()) as Partial<LiveHackathonData>;
        if (!active) return;
        setData((prev) => ({
          ...prev,
          ...json,
          partners: firestorePartnersLoaded
            ? prev.partners
            : Array.isArray(json.partners) && json.partners.length > 0
              ? json.partners
              : prev.partners,
        }));
      } catch {
        // Keep baseline data seamlessly if offline
      }
    };

    const handlePartnersUpdated = () => {
      loadPartnersFromFirebase();
    };

    loadPartnersFromFirebase();
    load();
    window.addEventListener('mwsc-partners-updated', handlePartnersUpdated);
    const timer = window.setInterval(load, 60 * 1000);
    return () => {
      active = false;
      window.removeEventListener('mwsc-partners-updated', handlePartnersUpdated);
      window.clearInterval(timer);
    };
  }, []);

  return data;
}
