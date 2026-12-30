import React from 'react';

interface NotFoundPageProps {
  onGoHome: () => void;
  onExploreEvents: () => void;
}

export const NotFoundPage: React.FC<NotFoundPageProps> = ({
  onGoHome,
  onExploreEvents,
}) => {
  return (
    <section className="relative min-h-[70vh] flex items-center justify-center px-4 py-20">
      <div className="max-w-lg mx-auto text-center space-y-5">
        <div aria-hidden="true" className="hc-404-digit text-[7rem] sm:text-[9rem] select-none">
          404
        </div>

        <h1 className="mw-section-title text-[#141926]">
          Page not found.
        </h1>

        <p className="text-sm sm:text-base text-[#525d73] leading-relaxed">
          That link isn’t part of the Marina Winter STEM Challenge 2027 site. Head home or claim a certificate.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button type="button" onClick={onGoHome} className="mw-btn-primary">
            Go home
          </button>
          <button type="button" onClick={onExploreEvents} className="mw-btn-outline">
            Claim certificate
          </button>
        </div>
      </div>
    </section>
  );
};
