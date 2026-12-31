import React, { useEffect, useRef, useState } from 'react';
import { Award, Check, Copy, Download, ImageDown, Mail, ShieldCheck, XCircle } from 'lucide-react';
import { HackathonPartner, PublicCertificate, TIER_LABELS } from '../types';
import {
  exportCertificatePdf,
  exportCertificatePng,
  renderCertificateToCanvas,
} from '../utils/certificateRenderer';
import { HACKATHON_ASSETS, HACKATHON_URLS } from '../data/hackathonData';
import { claimCertificateByEmail } from '../services/certificateStore';
import { ScrollReveal } from './ScrollReveal';

interface CertificateClaimPageProps {
  partners?: HackathonPartner[];
  onGoToVerify?: () => void;
}

export const CertificateClaimPage: React.FC<CertificateClaimPageProps> = ({
  partners,
  onGoToVerify,
}) => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState<'pdf' | 'png' | null>(null);
  const [copiedId, setCopiedId] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [certificate, setCertificate] = useState<PublicCertificate | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!certificate) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderCertificateToCanvas(canvas, certificate, partners).catch(() => {});
  }, [certificate, partners]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) {
      setErrorMessage('Enter the email from your submission.');
      return;
    }

    setLoading(true);
    setErrorMessage('');
    try {
      const result = await claimCertificateByEmail(trimmed);
      if (result.found && result.certificate) {
        setCertificate(result.certificate);
      } else {
        setCertificate(null);
        setErrorMessage(
          result.error ||
            'No certificate was found for that email yet. Check back after results on March 28, 2027.'
        );
      }
    } catch {
      setErrorMessage('Could not connect to the certificate database right now.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyId = () => {
    if (!certificate) return;
    navigator.clipboard.writeText(certificate.id);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  const handleDownloadPdf = async () => {
    if (!certificate) return;
    setExporting('pdf');
    try {
      await exportCertificatePdf(certificate, partners);
    } finally {
      setExporting(null);
    }
  };

  const handleDownloadPng = async () => {
    if (!certificate) return;
    setExporting('png');
    try {
      await exportCertificatePng(certificate, partners);
    } finally {
      setExporting(null);
    }
  };

  const handleReset = () => {
    setCertificate(null);
    setEmail('');
    setErrorMessage('');
    setCopiedId(false);
  };

  return (
    <section className="relative py-14 sm:py-18 min-h-[72vh]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#e6edf6]">
          <div className="space-y-1.5 max-w-xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#4f73f6]">
              <Award className="w-4 h-4" />
              <span>Official Certificates</span>
            </div>
            <h1 className="mw-section-title text-[#141926]">
              Claim your certificate
            </h1>
            <p className="text-sm sm:text-base text-[#525d73]">
              Enter your Devpost submission email to generate and download your certificate.
            </p>
          </div>

          <img
            src={HACKATHON_ASSETS.bannerSquare}
            alt="Marina Hackathon Winter 2027"
            referrerPolicy="no-referrer"
            className="w-20 h-20 rounded-xl border border-[#dfe8f3] bg-white p-1 object-contain shadow-sm hidden sm:block flex-shrink-0"
          />
        </div>

        {!certificate ? (
          <div className="max-w-xl mx-auto rounded-2xl border border-[#cfe0f5] bg-white p-6 sm:p-8 shadow-sm space-y-5">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="claim-email"
                  className="block text-xs font-bold uppercase tracking-wider text-[#525d73]"
                >
                  Submission Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#7c89a0] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="claim-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errorMessage) setErrorMessage('');
                    }}
                    placeholder="you@example.com"
                    autoComplete="email"
                    required
                    className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#f6fafe] border border-[#cfdced] text-[#141926] placeholder-[#8996ab] text-sm sm:text-base focus:outline-none focus:border-[#4f73f6] focus:bg-white transition-colors"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mw-btn-primary disabled:opacity-60"
              >
                {loading ? 'Checking...' : 'Generate Certificate'}
              </button>
            </form>

            {errorMessage && (
              <div
                role="alert"
                className="rounded-xl border border-[#f5bcc4] bg-[#fff4f6] p-4 flex items-start gap-2.5 text-sm"
              >
                <XCircle className="w-5 h-5 text-[#ec3750] flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-[#c21e36]">Not found</p>
                  <p className="text-[#525d73] text-xs sm:text-sm mt-0.5">{errorMessage}</p>
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-[#e6edf6] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#525d73]">
              <span>
                Help:{' '}
                <a
                  href={`mailto:${HACKATHON_URLS.email}`}
                  className="text-[#141926] font-medium underline underline-offset-2 hover:text-[#4f73f6]"
                >
                  {HACKATHON_URLS.email}
                </a>
              </span>
              {onGoToVerify && (
                <button
                  type="button"
                  onClick={onGoToVerify}
                  className="inline-flex items-center gap-1 text-[#4f73f6] font-semibold hover:underline cursor-pointer self-start sm:self-auto"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Verify an ID</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="rounded-2xl border border-[#84d8be] bg-[#eefbf6] p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="space-y-1">
                <p className="text-xs font-bold uppercase tracking-wider text-[#147a5c]">
                  Certificate Ready
                </p>
                <h2 data-no-translate className="text-2xl font-bold text-[#141926]">{certificate.name}</h2>
                <p className="text-sm font-semibold text-[#4f73f6]">
                  {TIER_LABELS[certificate.tier]}
                </p>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-[#455066] pt-1">
                  <span data-no-translate className="font-mono tabular-nums text-[#141926] font-bold select-all">
                    {certificate.id}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyId}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#4f73f6] hover:underline cursor-pointer"
                  >
                    {copiedId ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#147a5c]" />
                        <span className="text-[#147a5c]">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy ID</span>
                      </>
                    )}
                  </button>
                  <span aria-hidden="true">·</span>
                  <span>Issued {certificate.issuedDate}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={exporting !== null}
                  onClick={handleDownloadPdf}
                  className="mw-btn-red text-sm whitespace-nowrap disabled:opacity-60"
                >
                  <Download className="w-4 h-4" />
                  <span>{exporting === 'pdf' ? 'Saving PDF...' : 'Download PDF'}</span>
                </button>

                <button
                  type="button"
                  disabled={exporting !== null}
                  onClick={handleDownloadPng}
                  className="mw-btn-outline text-sm whitespace-nowrap disabled:opacity-60"
                >
                  <ImageDown className="w-4 h-4" />
                  <span>{exporting === 'png' ? 'Saving PNG...' : 'Download PNG'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleReset}
                  className="px-3 py-2 rounded-lg text-xs font-semibold text-[#525d73] hover:text-[#141926] hover:bg-white/70 cursor-pointer"
                >
                  Check another
                </button>
              </div>
            </div>

            <ScrollReveal delay={80}>
              <div className="overflow-hidden border border-[#cbd5e1] bg-white shadow-lg">
                <canvas
                  ref={canvasRef}
                  className="w-full h-auto block"
                  aria-label={`Certificate for ${certificate.name}`}
                />
              </div>
            </ScrollReveal>
          </div>
        )}
      </div>
    </section>
  );
};
