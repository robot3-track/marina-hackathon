import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  Check,
  Copy,
  Download,
  Eye,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  CertificateRecord,
  CertificateStats,
  CertificateTier,
  HackathonPartner,
  TIER_SHORT_LABELS,
} from '../types';
import { renderCertificateToCanvas } from '../utils/certificateRenderer';
import { HACKATHON_ASSETS } from '../data/hackathonData';
import { auth, FIREBASE_PROJECT_ID, googleProvider } from '../firebase';
import {
  bulkImportAdminCertificates,
  checkCurrentUserIsAdmin,
  computeCertificateStats,
  createAdminCertificate,
  DEFAULT_ISSUED_DATE,
  deleteAdminCertificate,
  loadAllAdminCertificates,
  loadPublicPartners,
  removePartner,
  savePartner,
  seedPartnersBatch,
  updateAdminCertificate,
} from '../services/certificateStore';
import { DEFAULT_PARTNERS } from '../hooks/useLiveHackathon';

function parseBulkLines(raw: string, defaultTier: CertificateTier) {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const parsed: Array<{
    name: string;
    email: string;
    tier: CertificateTier;
    projectTitle: string;
    teamName: string;
  }> = [];

  for (const line of lines) {
    const delimiter = line.includes('\t') ? '\t' : ',';
    const cols = line.split(delimiter).map((c) => c.trim());
    if (cols.length < 2) continue;
    if (/^name$/i.test(cols[0]) && /email/i.test(cols[1] ?? '')) continue;

    const col0IsEmail = cols[0].includes('@') && !cols[1].includes('@');
    const name = col0IsEmail ? cols[1] : cols[0];
    const email = col0IsEmail ? cols[0] : cols[1];

    const tierRaw = (cols[2] ?? '').toLowerCase().replace(/[\s-]+/g, '_');
    let tier: CertificateTier = defaultTier;
    if (
      tierRaw === '1st' ||
      tierRaw === '1st_place' ||
      tierRaw === 'first' ||
      tierRaw === 'first_place' ||
      tierRaw === 'winner'
    ) {
      tier = 'first_place';
    } else if (
      tierRaw === 'top10' ||
      tierRaw === 'top_10' ||
      tierRaw === 'recognition' ||
      tierRaw === 'finalist'
    ) {
      tier = 'top10';
    } else if (tierRaw === 'participant') {
      tier = 'participant';
    }

    parsed.push({
      name,
      email,
      tier,
      projectTitle: cols[3] ?? '',
      teamName: cols[4] ?? '',
    });
  }

  return parsed;
}

export const DevPortalPage: React.FC = () => {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const [section, setSection] = useState<'certificates' | 'partners'>('certificates');

  const [records, setRecords] = useState<CertificateRecord[]>([]);
  const [stats, setStats] = useState<CertificateStats>({
    total: 0,
    firstPlace: 0,
    top10: 0,
    participant: 0,
    claimed: 0,
  });
  const [loadingList, setLoadingList] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [partners, setPartners] = useState<HackathonPartner[]>([]);
  const [partnerName, setPartnerName] = useState('');
  const [partnerRole, setPartnerRole] = useState('Partner');
  const [partnerUrl, setPartnerUrl] = useState('');
  const [partnerLogoUrl, setPartnerLogoUrl] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [tierFilter, setTierFilter] = useState<'all' | CertificateTier>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [showAddForm, setShowAddForm] = useState(false);
  const [showBulkForm, setShowBulkForm] = useState(false);
  const [editingRecord, setEditingRecord] = useState<CertificateRecord | null>(null);

  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formTier, setFormTier] = useState<CertificateTier>('participant');
  const [formProject, setFormProject] = useState('');
  const [formTeam, setFormTeam] = useState('');
  const [formDate, setFormDate] = useState(DEFAULT_ISSUED_DATE);
  const [submitting, setSubmitting] = useState(false);

  const [bulkText, setBulkText] = useState('');
  const [bulkDefaultTier, setBulkDefaultTier] = useState<CertificateTier>('participant');
  const [bulkDate, setBulkDate] = useState(DEFAULT_ISSUED_DATE);

  const previewCanvasRef = useRef<HTMLCanvasElement>(null);

  const showToast = useCallback((type: 'ok' | 'err', text: string) => {
    setFeedback({ type, text });
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthError('');
      if (!nextUser) {
        setIsAdmin(false);
        setRecords([]);
        setAuthReady(true);
        return;
      }

      try {
        const allowed = await checkCurrentUserIsAdmin(nextUser);
        setIsAdmin(allowed);
        if (!allowed) {
          setAuthError(
            `Signed in as ${nextUser.email || 'unknown user'}, which is not an organizer admin for this portal.`
          );
        }
      } catch {
        setIsAdmin(false);
        setAuthError('Could not verify organizer permissions.');
      } finally {
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, []);

  const loadData = useCallback(async () => {
    setLoadingList(true);
    try {
      const [certBundle, partnerList] = await Promise.all([
        loadAllAdminCertificates(),
        loadPublicPartners(),
      ]);
      setRecords(certBundle.certificates);
      setStats(certBundle.stats);
      setSelectedId((prev) =>
        prev && certBundle.certificates.some((r) => r.id === prev)
          ? prev
          : certBundle.certificates[0]?.id ?? null
      );
      setPartners(partnerList);
    } catch {
      showToast('err', 'Failed to load data from Firebase.');
    } finally {
      setLoadingList(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (authReady && user && isAdmin) {
      loadData();
    }
  }, [authReady, user, isAdmin, loadData]);

  const activePreviewRecord = useMemo<CertificateRecord>(() => {
    const match = records.find((r) => r.id === selectedId);
    if (match) return match;
    return {
      id: 'MWSC-2027-DEMO-0001',
      name: 'Recipient Name',
      email: '',
      tier: 'participant',
      projectTitle: 'Coastal Flood Predictor',
      teamName: 'Marina Makers',
      issuedDate: DEFAULT_ISSUED_DATE,
      claimedAt: null,
      createdAt: '',
      updatedAt: '',
    };
  }, [records, selectedId]);

  useEffect(() => {
    if (!isAdmin || section !== 'certificates') return;
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    renderCertificateToCanvas(canvas, activePreviewRecord, partners).catch(() => {});
  }, [isAdmin, section, activePreviewRecord, partners]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((r) => {
      if (tierFilter !== 'all' && r.tier !== tierFilter) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        r.id.toLowerCase().includes(q) ||
        r.projectTitle.toLowerCase().includes(q) ||
        r.teamName.toLowerCase().includes(q)
      );
    });
  }, [records, searchQuery, tierFilter]);

  const parsedBulkPreview = useMemo(
    () => parseBulkLines(bulkText, bulkDefaultTier),
    [bulkText, bulkDefaultTier]
  );

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setAuthLoading(true);
    try {
      googleProvider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, googleProvider);
    } catch (err: any) {
      const code = typeof err?.code === 'string' ? err.code : '';
      if (code === 'auth/unauthorized-domain') {
        setAuthError(
          `Domain "${window.location.hostname}" is not authorized yet in Firebase Authentication. Add hackathon.marinahackclub.com and this domain in the Firebase Console under Authentication → Settings → Authorized domains (project ${FIREBASE_PROJECT_ID}).`
        );
      } else if (code === 'auth/popup-closed-by-user') {
        setAuthError('Sign-in popup was closed before completing.');
      } else {
        setAuthError(err?.message || 'Could not sign in with Google.');
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setFeedback(null);
    setAuthError('');
    setIsAdmin(false);
    setRecords([]);
  };

  const openAddModal = () => {
    setEditingRecord(null);
    setFormName('');
    setFormEmail('');
    setFormTier('participant');
    setFormProject('');
    setFormTeam('');
    setFormDate(DEFAULT_ISSUED_DATE);
    setShowBulkForm(false);
    setShowAddForm(true);
  };

  const openEditModal = (rec: CertificateRecord) => {
    setEditingRecord(rec);
    setFormName(rec.name);
    setFormEmail(rec.email);
    setFormTier(rec.tier);
    setFormProject(rec.projectTitle);
    setFormTeam(rec.teamName);
    setFormDate(rec.issuedDate || DEFAULT_ISSUED_DATE);
    setShowBulkForm(false);
    setShowAddForm(true);
  };

  const handleSaveEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    setSubmitting(true);
    setFeedback(null);

    try {
      if (editingRecord) {
        const updated = await updateAdminCertificate(
          editingRecord,
          {
            name: formName,
            email: formEmail,
            tier: formTier,
            projectTitle: formProject,
            teamName: formTeam,
            issuedDate: formDate,
          },
          records
        );
        const nextList = records.map((r) => (r.id === updated.id ? updated : r));
        setRecords(nextList);
        setStats(computeCertificateStats(nextList));
        showToast('ok', `Updated ${updated.name} (${updated.id}).`);
      } else {
        const created = await createAdminCertificate(
          {
            name: formName,
            email: formEmail,
            tier: formTier,
            projectTitle: formProject,
            teamName: formTeam,
            issuedDate: formDate,
          },
          records
        );
        const nextList = [created, ...records];
        setRecords(nextList);
        setStats(computeCertificateStats(nextList));
        setSelectedId(created.id);
        showToast('ok', `Awarded ${TIER_SHORT_LABELS[created.tier]} to ${created.name} · ${created.id}`);
      }
      setShowAddForm(false);
      setEditingRecord(null);
    } catch (err: any) {
      showToast('err', err?.message || 'Could not save certificate to Firebase.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleInlineTierChange = async (rec: CertificateRecord, nextTier: CertificateTier) => {
    if (!isAdmin || rec.tier === nextTier) return;
    try {
      const updated = await updateAdminCertificate(rec, { tier: nextTier }, records);
      const nextList = records.map((r) => (r.id === rec.id ? updated : r));
      setRecords(nextList);
      setStats(computeCertificateStats(nextList));
      setSelectedId(rec.id);
      showToast('ok', `Updated ${rec.name} to ${TIER_SHORT_LABELS[nextTier]}.`);
    } catch {
      showToast('err', 'Failed to update tier in Firebase.');
    }
  };

  const handleDelete = async (rec: CertificateRecord) => {
    if (!isAdmin) return;
    try {
      await deleteAdminCertificate(rec);
      const nextList = records.filter((r) => r.id !== rec.id);
      setRecords(nextList);
      setStats(computeCertificateStats(nextList));
      if (selectedId === rec.id) setSelectedId(null);
      showToast('ok', `Removed ${rec.name}.`);
    } catch {
      showToast('err', 'Failed to delete certificate.');
    }
  };

  const handleBulkImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || parsedBulkPreview.length === 0) return;

    setSubmitting(true);
    setFeedback(null);
    try {
      const { createdCount, skippedCount } = await bulkImportAdminCertificates(
        parsedBulkPreview,
        records,
        bulkDate
      );
      await loadData();
      setBulkText('');
      setShowBulkForm(false);
      showToast(
        'ok',
        `Imported ${createdCount} certificate${createdCount === 1 ? '' : 's'}${
          skippedCount > 0 ? ` (${skippedCount} duplicate${skippedCount === 1 ? '' : 's'} skipped)` : ''
        }.`
      );
    } catch {
      showToast('err', 'Bulk import failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(records, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'marina-winter-2027-certificates.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('ok', 'Exported JSON backup.');
  };

  const handleAddPartner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !partnerName.trim()) return;
    try {
      const created = await savePartner({
        name: partnerName,
        role: partnerRole,
        url: partnerUrl,
        logoUrl: partnerLogoUrl,
      });
      setPartners((prev) => [...prev, created]);
      window.dispatchEvent(new CustomEvent('mwsc-partners-updated'));
      setPartnerName('');
      setPartnerRole('Partner');
      setPartnerUrl('');
      setPartnerLogoUrl('');
      showToast('ok', `Added partner ${created.name}.`);
    } catch (err: any) {
      showToast('err', err?.message || 'Failed to add partner.');
    }
  };

  const handleSeedPartners = async () => {
    if (!isAdmin) return;
    try {
      await seedPartnersBatch(DEFAULT_PARTNERS);
      const list = await loadPublicPartners();
      setPartners(list);
      window.dispatchEvent(new CustomEvent('mwsc-partners-updated'));
      showToast('ok', 'Loaded default partners into Firebase.');
    } catch {
      showToast('err', 'Could not seed default partners.');
    }
  };

  const handleDeletePartner = async (id: string, name: string) => {
    if (!isAdmin) return;
    try {
      await removePartner(id);
      setPartners((prev) => prev.filter((p) => p.id !== id));
      window.dispatchEvent(new CustomEvent('mwsc-partners-updated'));
      showToast('ok', `Removed partner ${name}.`);
    } catch {
      showToast('err', 'Failed to remove partner.');
    }
  };

  const handleCopyId = (id: string) => {
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  if (!authReady) {
    return (
      <section className="relative min-h-[72vh] flex items-center justify-center px-4 py-16">
        <p className="text-sm text-[#525d73]">Checking organizer session...</p>
      </section>
    );
  }

  if (!user || !isAdmin) {
    return (
      <section className="relative min-h-[72vh] flex items-center justify-center px-4 py-16">
        <div className="w-full max-w-md rounded-2xl border border-[#dfe8f3] bg-white p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-col items-center text-center space-y-3">
            <img
              src={HACKATHON_ASSETS.bannerSquare}
              alt="Marina Hackathon Winter 2027"
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-xl border border-[#dfe8f3] p-1 object-contain"
            />
            <h1 className="mw-headline text-[#141926]">Dev Portal</h1>
            <p className="text-sm text-[#525d73]">
              Sign in with an authorized organizer Google account to manage certificates, live claim statuses, and partners.
            </p>
          </div>

          {authError && (
            <p role="alert" className="rounded-lg border border-[#f5bcc4] bg-[#fff4f6] px-3.5 py-2.5 text-xs sm:text-sm font-medium text-[#c21e36]">
              {authError}
            </p>
          )}

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={authLoading}
              className="w-full mw-btn-primary disabled:opacity-60"
            >
              <span>{authLoading ? 'Signing in...' : 'Sign in with Google'}</span>
            </button>

            {user && !isAdmin && (
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full mw-btn-outline text-sm"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign out</span>
              </button>
            )}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="relative py-10 sm:py-14 min-h-[75vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[#dfe8f3]">
          <div className="flex items-center gap-3">
            <img
              src={HACKATHON_ASSETS.bannerSquare}
              alt="Marina Hackathon"
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-lg border border-[#dfe8f3] p-0.5 object-contain bg-white"
            />
            <div>
              <h1 className="mw-headline sm:text-2xl text-[#141926]">Dev Portal</h1>
              <p className="text-xs sm:text-sm text-[#525d73]">
                {user.email} · Synced to Firebase
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-[#dfe8f3] bg-[#f4f9fd] p-0.5">
              <button
                type="button"
                onClick={() => setSection('certificates')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                  section === 'certificates'
                    ? 'bg-white text-[#141926] shadow-xs'
                    : 'text-[#525d73] hover:text-[#141926]'
                }`}
              >
                Certificates
              </button>
              <button
                type="button"
                onClick={() => setSection('partners')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                  section === 'partners'
                    ? 'bg-white text-[#141926] shadow-xs'
                    : 'text-[#525d73] hover:text-[#141926]'
                }`}
              >
                Partners ({partners.length})
              </button>
            </div>

            <button
              type="button"
              onClick={loadData}
              disabled={loadingList}
              className="mw-btn-outline !py-1.5 !px-3 text-xs whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingList ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="mw-btn-outline !py-1.5 !px-3 text-xs whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export</span>
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="mw-btn-outline !py-1.5 !px-3 text-xs whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign out</span>
            </button>
          </div>
        </div>

        {feedback && (
          <div
            role={feedback.type === 'err' ? 'alert' : 'status'}
            className={`rounded-xl border px-4 py-3 text-sm flex items-center justify-between gap-3 ${
              feedback.type === 'ok'
                ? 'border-[#84d8be] bg-[#eefbf6] text-[#147a5c]'
                : 'border-[#f5bcc4] bg-[#fff4f6] text-[#c21e36]'
            }`}
          >
            <span>{feedback.text}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Dismiss"
              className="opacity-70 hover:opacity-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {section === 'partners' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleAddPartner}
              className="lg:col-span-5 rounded-xl border border-[#dfe8f3] bg-white p-5 space-y-4"
            >
              <h2 className="text-base font-bold text-[#141926]">Add partner</h2>
              <div className="space-y-3">
                <input
                  type="text"
                  value={partnerName}
                  onChange={(e) => setPartnerName(e.target.value)}
                  placeholder="Partner name *"
                  required
                  className="w-full px-3 py-2 rounded-lg bg-[#f6fafe] border border-[#cfdced] text-sm text-[#141926] focus:border-[#4f73f6] focus:outline-none"
                />
                <input
                  type="text"
                  value={partnerRole}
                  onChange={(e) => setPartnerRole(e.target.value)}
                  placeholder="Role (e.g. Sponsor, Partner)"
                  className="w-full px-3 py-2 rounded-lg bg-[#f6fafe] border border-[#cfdced] text-sm text-[#141926] focus:border-[#4f73f6] focus:outline-none"
                />
                <input
                  type="url"
                  value={partnerUrl}
                  onChange={(e) => setPartnerUrl(e.target.value)}
                  placeholder="Website URL (https://...)"
                  className="w-full px-3 py-2 rounded-lg bg-[#f6fafe] border border-[#cfdced] text-sm text-[#141926] focus:border-[#4f73f6] focus:outline-none"
                />
                <input
                  type="text"
                  value={partnerLogoUrl}
                  onChange={(e) => setPartnerLogoUrl(e.target.value)}
                  placeholder="Logo URL (optional)"
                  className="w-full px-3 py-2 rounded-lg bg-[#f6fafe] border border-[#cfdced] text-sm text-[#141926] focus:border-[#4f73f6] focus:outline-none"
                />
              </div>
              <button type="submit" className="w-full mw-btn-primary text-sm">
                <Plus className="w-4 h-4" />
                <span>Add Partner</span>
              </button>
            </form>

            <div className="lg:col-span-7 rounded-xl border border-[#dfe8f3] bg-white divide-y divide-[#e6edf6]">
              {partners.length === 0 ? (
                <div className="p-8 text-center space-y-3">
                  <p className="text-sm text-[#525d73]">
                    No partners saved in Firebase yet.
                  </p>
                  <button
                    type="button"
                    onClick={handleSeedPartners}
                    className="mw-btn-outline text-xs"
                  >
                    Load default partners
                  </button>
                </div>
              ) : (
                partners.map((p) => (
                  <div key={p.id} className="p-4 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      {p.logoUrl ? (
                        <img
                          src={p.logoUrl}
                          alt={p.name}
                          referrerPolicy="no-referrer"
                          className="w-9 h-9 rounded-md border border-[#e6edf6] p-1 object-contain bg-white flex-shrink-0"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded-md bg-[#eef4fd] text-[#4f73f6] font-bold text-sm flex items-center justify-center flex-shrink-0">
                          {p.name.slice(0, 1).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-[#141926] truncate">{p.name}</p>
                        <p className="text-xs text-[#525d73] truncate">{p.role}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeletePartner(p.id, p.name)}
                      aria-label={`Remove ${p.name}`}
                      className="p-1.5 rounded text-[#7c89a0] hover:text-[#ec3750] hover:bg-[#fff4f6] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {[
                { label: 'Total', value: stats.total, color: 'text-[#141926]' },
                { label: '1st Place', value: stats.firstPlace, color: 'text-[#b58f00]' },
                { label: 'Top 10', value: stats.top10, color: 'text-[#4f73f6]' },
                { label: 'Participants', value: stats.participant, color: 'text-[#2b6ea3]' },
                { label: 'Claimed', value: stats.claimed, color: 'text-[#147a5c]' },
              ].map((s) => (
                <div
                  key={s.label}
                  className="rounded-xl border border-[#dfe8f3] bg-white px-4 py-3"
                >
                  <p className="text-xs text-[#525d73] font-medium">{s.label}</p>
                  <p className={`text-2xl font-bold font-mono tabular-nums mt-0.5 ${s.color}`}>
                    {s.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={openAddModal}
                  className="mw-btn-primary !py-2 !px-4 text-sm whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>Award Certificate</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddForm(false);
                    setShowBulkForm((v) => !v);
                  }}
                  className="mw-btn-outline !py-2 !px-4 text-sm whitespace-nowrap"
                >
                  <Upload className="w-4 h-4" />
                  <span>Bulk CSV</span>
                </button>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <div className="relative">
                  <Search className="w-4 h-4 text-[#7c89a0] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search name, email, or ID..."
                    className="w-full sm:w-60 pl-9 pr-3 py-2 rounded-lg bg-white border border-[#cfdced] text-sm text-[#141926] placeholder-[#8996ab] focus:outline-none focus:border-[#4f73f6]"
                  />
                </div>

                <div className="inline-flex rounded-lg border border-[#dfe8f3] bg-[#f4f9fd] p-0.5 gap-0.5">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'first_place', label: '1st' },
                      { id: 'top10', label: 'Top 10' },
                      { id: 'participant', label: 'Participant' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setTierFilter(tab.id)}
                      className={`px-2.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
                        tierFilter === tab.id
                          ? 'bg-white text-[#141926] shadow-xs'
                          : 'text-[#525d73] hover:text-[#141926]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {showAddForm && (
              <form
                onSubmit={handleSaveEntry}
                className="rounded-xl border border-[#4f73f6]/40 bg-white p-5 space-y-4 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-[#141926]">
                    {editingRecord ? `Edit ${editingRecord.id}` : 'Award Certificate'}
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddForm(false);
                      setEditingRecord(null);
                    }}
                    className="p-1 text-[#7c89a0] hover:text-[#141926] cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="Full name *"
                    required
                    className="px-3 py-2 rounded-lg bg-[#f6fafe] border border-[#cfdced] text-sm text-[#141926] focus:border-[#4f73f6] focus:outline-none"
                  />
                  <input
                    type="email"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    placeholder="Submission email *"
                    required
                    className="px-3 py-2 rounded-lg bg-[#f6fafe] border border-[#cfdced] text-sm text-[#141926] focus:border-[#4f73f6] focus:outline-none"
                  />
                  <select
                    value={formTier}
                    onChange={(e) => setFormTier(e.target.value as CertificateTier)}
                    className="px-3 py-2 rounded-lg bg-[#f6fafe] border border-[#cfdced] text-sm text-[#141926] focus:border-[#4f73f6] focus:outline-none"
                  >
                    <option value="participant">Participant</option>
                    <option value="top10">Top 10 Recognition</option>
                    <option value="first_place">1st Overall Place</option>
                  </select>
                  <input
                    type="text"
                    value={formProject}
                    onChange={(e) => setFormProject(e.target.value)}
                    placeholder="Project title (optional)"
                    className="px-3 py-2 rounded-lg bg-[#f6fafe] border border-[#cfdced] text-sm text-[#141926] focus:border-[#4f73f6] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={formTeam}
                    onChange={(e) => setFormTeam(e.target.value)}
                    placeholder="Team name (optional)"
                    className="px-3 py-2 rounded-lg bg-[#f6fafe] border border-[#cfdced] text-sm text-[#141926] focus:border-[#4f73f6] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    placeholder="Issued date"
                    className="px-3 py-2 rounded-lg bg-[#f6fafe] border border-[#cfdced] text-sm text-[#141926] focus:border-[#4f73f6] focus:outline-none"
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddForm(false);
                      setEditingRecord(null);
                    }}
                    className="mw-btn-outline !py-1.5 !px-3.5 text-sm"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="mw-btn-primary !py-1.5 !px-4 text-sm disabled:opacity-60"
                  >
                    {submitting ? 'Saving...' : editingRecord ? 'Save' : 'Assign & Generate ID'}
                  </button>
                </div>
              </form>
            )}

            {showBulkForm && (
              <form
                onSubmit={handleBulkImport}
                className="rounded-xl border border-[#dfe8f3] bg-white p-5 space-y-4 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-[#141926]">Bulk import</h2>
                  <button
                    type="button"
                    onClick={() => setShowBulkForm(false)}
                    className="p-1 text-[#7c89a0] hover:text-[#141926] cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <p className="text-xs text-[#525d73]">
                  One per line: <span className="font-mono text-[#141926]">Name, Email, Tier, Project, Team</span>. Unique IDs generate automatically.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <select
                    value={bulkDefaultTier}
                    onChange={(e) => setBulkDefaultTier(e.target.value as CertificateTier)}
                    className="px-3 py-2 rounded-lg bg-[#f6fafe] border border-[#cfdced] text-sm text-[#141926] focus:border-[#4f73f6] focus:outline-none"
                  >
                    <option value="participant">Default: Participant</option>
                    <option value="top10">Default: Top 10</option>
                    <option value="first_place">Default: 1st Place</option>
                  </select>
                  <input
                    type="text"
                    value={bulkDate}
                    onChange={(e) => setBulkDate(e.target.value)}
                    placeholder="Issued date"
                    className="px-3 py-2 rounded-lg bg-[#f6fafe] border border-[#cfdced] text-sm text-[#141926] focus:border-[#4f73f6] focus:outline-none"
                  />
                </div>

                <textarea
                  rows={5}
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  placeholder={'Alex Rivera, alex@example.com, first_place, Coastal Guard\nSam Chen, sam@example.com, top10'}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#f6fafe] border border-[#cfdced] text-xs sm:text-sm font-mono text-[#141926] focus:border-[#4f73f6] focus:outline-none"
                />

                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono tabular-nums text-[#525d73]">
                    {parsedBulkPreview.length} rows ready
                  </span>
                  <button
                    type="submit"
                    disabled={submitting || parsedBulkPreview.length === 0}
                    className="mw-btn-primary !py-1.5 !px-4 text-sm disabled:opacity-50"
                  >
                    {submitting ? 'Importing...' : `Import ${parsedBulkPreview.length}`}
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              <div className="xl:col-span-7 rounded-xl border border-[#dfe8f3] bg-white overflow-hidden">
                {loadingList ? (
                  <div className="p-10 text-center text-sm text-[#525d73]">Loading...</div>
                ) : filteredRecords.length === 0 ? (
                  <div className="p-10 text-center space-y-2">
                    <p className="font-bold text-[#141926]">
                      {records.length === 0 ? 'No certificates yet' : 'No matches'}
                    </p>
                    <p className="text-sm text-[#525d73]">
                      {records.length === 0
                        ? 'Add entrants or import a CSV list to issue verifiable IDs in Firebase.'
                        : 'Try another search or tier filter.'}
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto max-h-[520px] overflow-y-auto">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                      <thead className="sticky top-0 bg-[#f4f9fd] text-[#525d73] text-[11px] uppercase tracking-wider border-b border-[#dfe8f3]">
                        <tr>
                          <th className="py-2.5 px-3">Recipient</th>
                          <th className="py-2.5 px-2.5">Tier</th>
                          <th className="py-2.5 px-2.5">ID</th>
                          <th className="py-2.5 px-2.5 text-center">Claimed</th>
                          <th className="py-2.5 px-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#eef3f9]">
                        {filteredRecords.map((rec) => {
                          const isSelected = rec.id === selectedId;
                          return (
                            <tr
                              key={rec.id}
                              onClick={() => setSelectedId(rec.id)}
                              className={`cursor-pointer ${
                                isSelected ? 'bg-[#eef4ff]' : 'hover:bg-[#f9fcff]'
                              }`}
                            >
                              <td className="py-2.5 px-3">
                                <p className="font-bold text-[#141926] leading-tight">{rec.name}</p>
                                <p className="text-xs text-[#69758a] font-mono truncate max-w-[190px]">
                                  {rec.email}
                                </p>
                              </td>
                              <td className="py-2.5 px-2.5" onClick={(e) => e.stopPropagation()}>
                                <select
                                  value={rec.tier}
                                  aria-label={`Tier for ${rec.name}`}
                                  onChange={(e) =>
                                    handleInlineTierChange(rec, e.target.value as CertificateTier)
                                  }
                                  className="px-2 py-1 rounded border border-[#cfdced] bg-white text-xs font-semibold text-[#141926] focus:border-[#4f73f6] focus:outline-none cursor-pointer"
                                >
                                  <option value="participant">Participant</option>
                                  <option value="top10">Top 10</option>
                                  <option value="first_place">1st Place</option>
                                </select>
                              </td>
                              <td className="py-2.5 px-2.5 font-mono tabular-nums text-xs whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5">
                                  <span className="text-[#1f2a44]">{rec.id}</span>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleCopyId(rec.id);
                                    }}
                                    aria-label={`Copy ${rec.id}`}
                                    className="text-[#7c89a0] hover:text-[#141926] cursor-pointer"
                                  >
                                    {copiedId === rec.id ? (
                                      <Check className="w-3.5 h-3.5 text-[#147a5c]" />
                                    ) : (
                                      <Copy className="w-3.5 h-3.5" />
                                    )}
                                  </button>
                                </div>
                              </td>
                              <td className="py-2.5 px-2.5 text-center text-xs font-medium">
                                {rec.claimedAt ? (
                                  <span className="text-[#147a5c]">Yes</span>
                                ) : (
                                  <span className="text-[#8996ab]">No</span>
                                )}
                              </td>
                              <td
                                className="py-2.5 px-3 text-right whitespace-nowrap"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <div className="inline-flex items-center gap-0.5">
                                  <button
                                    type="button"
                                    onClick={() => setSelectedId(rec.id)}
                                    aria-label="Preview"
                                    className="p-1.5 rounded text-[#525d73] hover:text-[#141926] hover:bg-[#eef4fb] cursor-pointer"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openEditModal(rec)}
                                    aria-label="Edit"
                                    className="p-1.5 rounded text-[#525d73] hover:text-[#4f73f6] hover:bg-[#eef4fb] cursor-pointer"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDelete(rec)}
                                    aria-label="Delete"
                                    className="p-1.5 rounded text-[#7c89a0] hover:text-[#ec3750] hover:bg-[#fff4f6] cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="xl:col-span-5 space-y-2">
                <div className="flex items-center justify-between text-xs text-[#525d73] px-1">
                  <span className="font-semibold truncate">
                    {records.length > 0 && selectedId
                      ? `Preview · ${activePreviewRecord.name}`
                      : 'Certificate design'}
                  </span>
                  <span className="font-mono">{TIER_SHORT_LABELS[activePreviewRecord.tier]}</span>
                </div>
                <div className="overflow-hidden border border-[#cbd5e1] bg-white shadow-md">
                  <canvas
                    ref={previewCanvasRef}
                    className="w-full h-auto block"
                    aria-label="Certificate preview"
                  />
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
};
