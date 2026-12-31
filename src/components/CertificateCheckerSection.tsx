import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Search, ShieldCheck, XCircle } from 'lucide-react';
import { HackathonPartner, PublicCertificate, TIER_LABELS } from '../types';
import { renderCertificateToCanvas } from '../utils/certificateRenderer';
import { verifyCertificateById } from '../services/certificateStore';
import { ScrollReveal } from './ScrollReveal';

interface CertificateCheckerSectionProps {
  partners?: HackathonPartner[];
}

export const CertificateCheckerSection: React.FC<CertificateCheckerSectionProps> = ({
  partners,
}) => {
  const [certId, setCertId] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<
    | { state: 'idle' }
    | { state: 'valid'; certificate: PublicCertificate }
    | { state: 'invalid'; message: string }
  >({ state: 'idle' });
  const [showPreview, setShowPreview] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!showPreview || result.state !== 'valid') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderCertificateToCanvas(canvas, result.certificate, partners).catch(() => {});
  }, [showPreview, result, partners]);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = certId.trim().toUpperCase();
    if (!cleaned) {
      setResult({ state: 'invalid', message: 'Enter a certificate ID to check.' });
      setShowPreview(false);
      return;
    }

    setLoading(true);
    setShowPreview(false);
    try {
      const check = await verifyCertificateById(cleaned);
      if (check.valid && check.certificate) {
        setResult({ state: 'valid', certificate: check.certificate });
      } else {
        setResult({
          state: 'invalid',
          message:
            check.error ||
            'No certificate matching that ID was found in the official registry.',
        });
      }
    } catch {
      setResult({
        state: 'invalid',
        message: 'Could not reach the certificate database right now.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setCertId('');
    setResult({ state: 'idle' });
    setShowPreview(false);
  };

  const tierColor = (tier: PublicCertificate['tier']) => {
    if (tier === 'first_place') return 'text-[#a37d00]';
    if (tier === 'top10') return 'text-[#3b5ee6]';
    return 'text-[#2b6ea3]';
  };

  return (
    <section
      id="verify"
      className="relative py-12 sm:py-16 border-t border-[#e6edf6]"
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
        <div className="rounded-2xl border border-[#cfe0f5] bg-white p-6 sm:p-8 shadow-sm space-y-5">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#4f73f6]">
              <ShieldCheck className="w-4 h-4" />
              <span>Certificate Checker</span>
            </div>
            <h2 className="mw-headline sm:text-2xl text-[#141926]">
              Verify a certificate ID
            </h2>
            <p className="text-sm text-[#525d73]">
              Enter an official ID from a generated certificate to confirm it is authentic.
            </p>
          </div>

          <form onSubmit={handleVerify} className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#7c89a0] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={certId}
                onChange={(e) => setCertId(e.target.value.toUpperCase())}
                placeholder="MWSC-2027-XXXX-XXXX"
                aria-label="Certificate ID"
                className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#f6fafe] border border-[#cfdced] text-[#141926] placeholder-[#8996ab] font-mono text-sm tracking-wide focus:outline-none focus:border-[#4f73f6] focus:bg-white transition-colors"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mw-btn-primary whitespace-nowrap disabled:opacity-60"
            >
              {loading ? 'Checking...' : 'Verify ID'}
            </button>

            {result.state !== 'idle' && (
              <button
                type="button"
                onClick={handleReset}
                className="mw-btn-outline whitespace-nowrap"
              >
                Clear
              </button>
            )}
          </form>

          {result.state === 'valid' && (
            <div className="rounded-xl border border-[#84d8be] bg-[#eefbf6] p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-sm font-bold text-[#147a5c]">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Verified Authentic</span>
                  </div>
                  <h3 data-no-translate className="text-xl font-bold text-[#141926]">
                    {result.certificate.name}
                  </h3>
                  <p className={`text-sm font-semibold ${tierColor(result.certificate.tier)}`}>
                    {TIER_LABELS[result.certificate.tier]}
                  </p>
                </div>

                <div className="sm:text-right font-mono tabular-nums text-xs">
                  <p className="text-[#525d73]">Certificate ID</p>
                  <p data-no-translate className="text-[#141926] font-bold select-all">{result.certificate.id}</p>
                </div>
              </div>

              <div className="pt-3 border-t border-[#ccece0] flex flex-wrap items-center justify-between gap-3 text-xs text-[#455066]">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <span>Issued {result.certificate.issuedDate}</span>
                  <span aria-hidden="true">·</span>
                  <span className={result.certificate.claimedAt ? 'font-semibold text-[#147a5c]' : 'text-[#525d73]'}>
                    {result.certificate.claimedAt ? 'Claimed' : 'Unclaimed'}
                  </span>
                  {result.certificate.projectTitle && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Project: <strong data-no-translate className="text-[#141926]">{result.certificate.projectTitle}</strong></span>
                    </>
                  )}
                  {result.certificate.teamName && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Team: <strong data-no-translate className="text-[#141926]">{result.certificate.teamName}</strong></span>
                    </>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setShowPreview((prev) => !prev)}
                  className="font-semibold text-[#4f73f6] hover:underline cursor-pointer whitespace-nowrap"
                >
                  {showPreview ? 'Hide preview' : 'Preview certificate'}
                </button>
              </div>

              {showPreview && (
                <div className="overflow-hidden border border-[#cbd5e1] bg-white shadow-md">
                  <canvas
                    ref={canvasRef}
                    className="w-full h-auto block"
                    aria-label={`Verified certificate preview for ${result.certificate.name}`}
                  />
                </div>
              )}
            </div>
          )}

          {result.state === 'invalid' && (
            <div
              role="alert"
              className="rounded-xl border border-[#f5bcc4] bg-[#fff4f6] p-4 flex items-start gap-2.5 text-sm text-[#141926]"
            >
              <XCircle className="w-5 h-5 text-[#ec3750] flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-[#c21e36]">Not found</p>
                <p className="text-[#525d73] text-xs sm:text-sm mt-0.5">{result.message}</p>
              </div>
            </div>
          )}
        </div>
        </ScrollReveal>
      </div>
    </section>
  );
};
