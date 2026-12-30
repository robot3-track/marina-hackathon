import { Router } from 'express';
import fs from 'fs';
import path from 'path';

const PARTNERS_SEED_FILE = path.resolve(process.cwd(), 'data', 'partners.json');
const DEVPOST_API_URL = 'https://devpost.com/api/hackathons?search=Marina+Winter+STEM';
const DEVPOST_CACHE_TTL_MS = 60 * 1000;

const DEFAULT_PARTNERS = [
  {
    id: 'partner-hackclub-marina',
    name: 'Hack Club Marina',
    role: 'Host Chapter',
    url: 'https://www.instagram.com/hackclub.marina',
    logoUrl: '/hackclub-marina-logo.png',
  },
  {
    id: 'partner-cognita-solutions',
    name: 'Cognita Solutions',
    role: 'Partner',
    url: 'https://marina-stem-winter-2027.devpost.com/',
    logoUrl: '/cognita-solutions-logo.svg',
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
    url: 'https://hcb.hackclub.com/donations/start/hackclub-marina-chapter',
    logoUrl: '/hcb-dark.svg',
  },
  {
    id: 'partner-devpost',
    name: 'Devpost',
    role: 'Submission Platform',
    url: 'https://marina-stem-winter-2027.devpost.com/',
    logoUrl: '/devpost.svg',
  },
];

let devpostCache = null;

function stripHtmlTags(input) {
  if (typeof input !== 'string') return '';
  return input.replace(/<[^>]*>/g, '').trim();
}

function isSafeHttpUrl(url) {
  if (!url || typeof url !== 'string') return true;
  if (url.startsWith('/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function sanitizePartner(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = typeof raw.id === 'string' ? raw.id.trim().slice(0, 80) : '';
  const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 100) : '';
  const role = typeof raw.role === 'string' ? raw.role.trim().slice(0, 80) : 'Partner';
  const url = typeof raw.url === 'string' && isSafeHttpUrl(raw.url) ? raw.url.trim().slice(0, 300) : '';
  const logoUrl =
    typeof raw.logoUrl === 'string' && isSafeHttpUrl(raw.logoUrl) ? raw.logoUrl.trim().slice(0, 300) : '';
  if (!id || !name) return null;
  return {
    id,
    name,
    role: role || 'Partner',
    url: url || 'https://marina-stem-winter-2027.devpost.com/',
    logoUrl,
  };
}

function readPartners() {
  try {
    if (!fs.existsSync(PARTNERS_SEED_FILE)) return DEFAULT_PARTNERS;
    const parsed = JSON.parse(fs.readFileSync(PARTNERS_SEED_FILE, 'utf8'));
    if (!Array.isArray(parsed)) return DEFAULT_PARTNERS;
    const cleaned = parsed.map(sanitizePartner).filter(Boolean);
    return cleaned.length > 0 ? cleaned : DEFAULT_PARTNERS;
  } catch {
    return DEFAULT_PARTNERS;
  }
}

function getBaselineHackathon() {
  return {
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
    url: 'https://marina-stem-winter-2027.devpost.com/',
    rulesUrl: 'https://marina-stem-winter-2027.devpost.com/rules',
    participantsUrl: 'https://marina-stem-winter-2027.devpost.com/participants',
    startSubmissionUrl: 'https://marina-stem-winter-2027.devpost.com/challenges/start_a_submission',
    galleryUrl: 'https://marina-stem-winter-2027.devpost.com/project-gallery',
    thumbnailUrl: '',
  };
}

async function fetchLiveDevpost() {
  const now = Date.now();
  if (devpostCache && now - devpostCache.fetchedAt < DEVPOST_CACHE_TTL_MS) {
    return devpostCache.payload;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(DEVPOST_API_URL, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) throw new Error('Devpost API error');
    const json = await response.json();
    const list = Array.isArray(json?.hackathons) ? json.hackathons : [];
    const match =
      list.find((h) => h?.id === 32506) ||
      list.find((h) => typeof h?.url === 'string' && h.url.includes('marina-stem-winter-2027')) ||
      list[0];

    if (!match) throw new Error('Hackathon not found in response');

    const rawUrl =
      typeof match.url === 'string' &&
      isSafeHttpUrl(match.url) &&
      new URL(match.url).hostname.endsWith('.devpost.com')
        ? match.url.replace(/\/+$/, '') + '/'
        : 'https://marina-stem-winter-2027.devpost.com/';

    const thumbRaw = typeof match.thumbnail_url === 'string' ? match.thumbnail_url : '';
    const thumbnailUrl = thumbRaw.startsWith('//') ? `https:${thumbRaw}` : thumbRaw;

    const result = {
      live: true,
      syncedAt: new Date().toISOString(),
      data: {
        id: Number(match.id) || 32506,
        title: typeof match.title === 'string' ? stripHtmlTags(match.title).slice(0, 140) : 'Marina Winter STEM Challenge 2027',
        location: stripHtmlTags(match.displayed_location?.location).slice(0, 80) || 'Online',
        openState: typeof match.open_state === 'string' ? match.open_state.slice(0, 40) : 'upcoming',
        timeLeft: typeof match.time_left_to_submission === 'string' ? stripHtmlTags(match.time_left_to_submission).slice(0, 80) : 'Upcoming',
        submissionPeriod: typeof match.submission_period_dates === 'string' ? stripHtmlTags(match.submission_period_dates).slice(0, 80) : 'Jan 01 - Mar 20, 2027',
        themes: Array.isArray(match.themes)
          ? match.themes.map((t) => (typeof t?.name === 'string' ? stripHtmlTags(t.name).slice(0, 40) : '')).filter(Boolean).slice(0, 10)
          : ['Beginner Friendly', 'Design', 'Open Ended'],
        prizeAmount: stripHtmlTags(match.prize_amount).slice(0, 40) || '$25',
        prizesCounts: {
          cash: Number(match.prizes_counts?.cash ?? 1),
          other: Number(match.prizes_counts?.other ?? 2),
        },
        registrationsCount: Number(match.registrations_count ?? 0),
        organizationName: typeof match.organization_name === 'string' ? stripHtmlTags(match.organization_name).slice(0, 100) : 'Hack Club Marina Chapter',
        winnersAnnounced: Boolean(match.winners_announced),
        url: rawUrl,
        rulesUrl: `${rawUrl}rules`,
        participantsUrl: `${rawUrl}participants`,
        startSubmissionUrl:
          typeof match.start_a_submission_url === 'string' && isSafeHttpUrl(match.start_a_submission_url)
            ? match.start_a_submission_url
            : `${rawUrl}challenges/start_a_submission`,
        galleryUrl:
          typeof match.submission_gallery_url === 'string' && isSafeHttpUrl(match.submission_gallery_url)
            ? match.submission_gallery_url
            : `${rawUrl}project-gallery`,
        thumbnailUrl: isSafeHttpUrl(thumbnailUrl) ? thumbnailUrl : '',
      },
    };
    devpostCache = { fetchedAt: now, payload: result };
    return result;
  } catch {
    return {
      live: false,
      syncedAt: new Date().toISOString(),
      data: getBaselineHackathon(),
    };
  } finally {
    clearTimeout(timeout);
  }
}

export function createApiRouter() {
  const router = Router();

  router.get('/hackathon/live', async (_req, res) => {
    const result = await fetchLiveDevpost();
    res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
    res.json({
      live: result.live,
      syncedAt: result.syncedAt,
      ...result.data,
      partners: readPartners(),
    });
  });

  router.get('/partners', (_req, res) => {
    res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
    res.json({ partners: readPartners() });
  });

  router.use((_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  router.use((_err, _req, res, _next) => {
    res.status(500).json({ error: 'Internal server error.' });
  });

  return router;
}
