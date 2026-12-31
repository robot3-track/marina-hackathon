import React, { useState, useEffect, useCallback } from 'react';
import { DynamicBackground } from './components/DynamicBackground';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { CertificateCheckerSection } from './components/CertificateCheckerSection';
import { HackathonDetailsSection } from './components/HackathonDetailsSection';
import { HackathonPrizesSection } from './components/HackathonPrizesSection';
import { PartnersSection } from './components/PartnersSection';
import { InstagramSection } from './components/InstagramSection';
import { CertificateClaimPage } from './components/CertificateClaimPage';
import { DevPortalPage } from './components/DevPortalPage';
import { NotFoundPage } from './components/NotFoundPage';
import { Footer } from './components/Footer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LanguageProvider } from './context/LanguageContext';
import { useLiveHackathon } from './hooks/useLiveHackathon';

const ROUTE_TO_TAB: Record<string, string> = {
  '/': 'overview',
  '/index.html': 'overview',
  '/overview': 'overview',
  '/about': 'overview',
  '/schedule': 'schedule',
  '/rules': 'schedule',
  '/prizes': 'prizes',
  '/partners': 'overview',
  '/claim': 'claim',
  '/verify': 'verify',
  '/instagram': 'instagram',
  '/dev-portal': 'dev-portal',
  '/president': 'dev-portal',
};

const TAB_TO_ROUTE: Record<string, string> = {
  overview: '/',
  schedule: '/schedule',
  prizes: '/prizes',
  claim: '/claim',
  verify: '/verify',
  instagram: '/instagram',
  'dev-portal': '/dev-portal',
  'not-found': '/404',
};

const VALID_SECTION_HASHES = new Set([
  '#overview',
  '#verify',
  '#schedule',
  '#prizes',
  '#partners',
  '#instagram',
]);

function normalizePath(rawPath: string): string {
  const collapsed = rawPath.replace(/\/+/g, '/').replace(/\/+$/, '');
  return (collapsed || '/').toLowerCase();
}

function resolveTabFromLocation(): string {
  if (typeof window === 'undefined') return 'overview';

  const path = normalizePath(window.location.pathname);
  const hash = window.location.hash.trim().toLowerCase();

  if (hash.startsWith('#/')) {
    const hashPath = normalizePath(hash.slice(1).split('?')[0]);
    return ROUTE_TO_TAB[hashPath] ?? 'not-found';
  }

  const matchedTab = ROUTE_TO_TAB[path];
  if (!matchedTab) {
    return 'not-found';
  }

  if (hash && matchedTab === 'overview' && !VALID_SECTION_HASHES.has(hash)) {
    return 'not-found';
  }

  return matchedTab;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<string>(resolveTabFromLocation);
  const hackathon = useLiveHackathon();

  const handleTabChange = useCallback((tab: string) => {
    const nextTab = tab in TAB_TO_ROUTE ? tab : 'not-found';
    setActiveTab(nextTab);

    if (typeof window !== 'undefined') {
      const targetPath =
        nextTab === 'not-found'
          ? ROUTE_TO_TAB[normalizePath(window.location.pathname)]
            ? '/404'
            : window.location.pathname
          : TAB_TO_ROUTE[nextTab];

      if (window.location.pathname !== targetPath || window.location.hash) {
        window.history.pushState({ tab: nextTab }, '', targetPath);
      }
    }

    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, []);

  useEffect(() => {
    const syncFromUrl = () => {
      setActiveTab(resolveTabFromLocation());
    };

    window.addEventListener('popstate', syncFromUrl);
    window.addEventListener('hashchange', syncFromUrl);
    return () => {
      window.removeEventListener('popstate', syncFromUrl);
      window.removeEventListener('hashchange', syncFromUrl);
    };
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });

    if (typeof document !== 'undefined') {
      const titles: Record<string, string> = {
        overview: `${hackathon.title} — Hack Club Marina`,
        schedule: `Schedule & Rules | ${hackathon.title}`,
        prizes: `Prizes & Criteria | ${hackathon.title}`,
        claim: `Claim Certificate | ${hackathon.title}`,
        verify: `Verify Certificate ID | ${hackathon.title}`,
        instagram: `Instagram | ${hackathon.title}`,
        'dev-portal': `Dev Portal | ${hackathon.title}`,
        'not-found': `404 | ${hackathon.title}`,
      };
      document.title = titles[activeTab] ?? titles.overview;
    }
  }, [activeTab, hackathon.title]);

  return (
    <ErrorBoundary>
    <LanguageProvider>
    <div className="relative min-h-screen flex flex-col bg-white text-[#141926] font-sans selection:bg-[#4f73f6] selection:text-white">
      <DynamicBackground />

      <Header
        activeTab={activeTab}
        setActiveTab={handleTabChange}
        registerUrl={hackathon.url}
      />

      <main className="relative z-10 flex-1">
        {activeTab === 'overview' && (
          <>
            <Hero setActiveTab={handleTabChange} hackathon={hackathon} />
            <CertificateCheckerSection />
            <HackathonDetailsSection hackathon={hackathon} />
            <HackathonPrizesSection setActiveTab={handleTabChange} hackathon={hackathon} />
            <PartnersSection partners={hackathon.partners} />
            <InstagramSection />
          </>
        )}

        {activeTab === 'schedule' && <HackathonDetailsSection hackathon={hackathon} />}

        {activeTab === 'prizes' && (
          <>
            <HackathonPrizesSection setActiveTab={handleTabChange} hackathon={hackathon} />
            <PartnersSection partners={hackathon.partners} />
          </>
        )}

        {activeTab === 'claim' && (
          <CertificateClaimPage onGoToVerify={() => handleTabChange('verify')} />
        )}

        {activeTab === 'verify' && <CertificateCheckerSection />}

        {activeTab === 'instagram' && <InstagramSection />}

        {activeTab === 'dev-portal' && <DevPortalPage />}

        {activeTab === 'not-found' && (
          <NotFoundPage
            onGoHome={() => handleTabChange('overview')}
            onExploreEvents={() => handleTabChange('claim')}
          />
        )}
      </main>

      <Footer setActiveTab={handleTabChange} />
    </div>
    </LanguageProvider>
    </ErrorBoundary>
  );
}
