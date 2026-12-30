import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Eye,
  Lock,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  AdminStatusResponse,
  CertificateRecord,
  CertificateStats,
  CertificateTier,
  HackathonPartner,
  TIER_SHORT_LABELS,
} from '../types';
import { renderCertificateToCanvas } from '../utils/certificateRenderer';
import { HACKATHON_ASSETS } from '../data/hackathonData';

const DEFAULT_ISSUED_DATE = 'March 28, 2027';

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
  const [token, setToken] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<AdminStatusResponse | null>(null);
  const [pinInput, setPinInput] = useState('');
  const [confirmPinInput, setConfirmPinInput] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const [section, setSection] = useState<'certificates' | 'partners'>('certificates');

  // Certificate registry state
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

  // Partners state
  const [partners, setPartners] = useState<HackathonPartner[]>([]);
  const [partnerName, setPartnerName] = useState('');
  const [partnerRole, setPartnerRole] = useState('Partner');
  const [partnerUrl, setPartnerUrl] = useState('');
  const [partnerLogoUrl, setPartnerLogoUrl] = useState('');

  // Filters & selection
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
    fetch('/api/admin/status')
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const data = (await res.json()) as AdminStatusResponse;
        setAuthStatus(data);
      })
      .catch((err) => {
        const detail = err instanceof Error ? err.message : 'unreachable';
        setAuthStatus({ configured: true, source: 'env' });
        setAuthError(
          `Admin API could not be reached (${detail}). Please make sure the server is running and redeployed.`
        );
      });
  }, []);

  const authHeaders = useCallback(
    () => ({
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    }),
    [token]
  );

  const loadData = useCallback(
    async (activeToken: string) => {
      setLoadingList(true);
      try {
        const [certRes, partnerRes] = await Promise.all([
          fetch('/api/admin/certificates', {
            headers: { Authorization: `Bearer ${activeToken}` },
          }),
          fetch('/api/partners'),
        ]);

        if (certRes.status === 401) {
          setToken(null);
          setAuthError('Your session expired. Please unlock again.');
          return;
        }

        const certData = await certRes.json();
        const list: CertificateRecord[] = Array.isArray(certData.certificates)
          ? certData.certificates
          : [];
        setRecords(list);
        if (certData.stats) setStats(certData.stats);
        setSelectedId((prev) =>
          prev && list.some((r) => r.id === prev) ? prev : list[0]?.id ?? null
        );

        if (partnerRes.ok) {
          const pData = await partnerRes.json();
          if (Array.isArray(pData.partners)) setPartners(pData.partners);
        }
      } catch {
        showToast('err', 'Failed to load data.');
      } finally {
        setLoadingList(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    if (token) loadData(token);
  }, [token, loadData]);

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
    if (!token || section !== 'certificates') return;
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    renderCertificateToCanvas(canvas, activePreviewRecord).catch(() => {});
  }, [token, section, activePreviewRecord]);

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

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const isSetup = authStatus && !authStatus.configured;

    if (isSetup && pinInput.trim() !== confirmPinInput.trim()) {
      setAuthError('PIN entries do not match.');
      return;
    }

    setAuthLoading(true);
    try {
      const endpoint = isSetup ? '/api/admin/setup' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: pinInput.trim() }),
      });
      const rawText = await res.text();
      let data: { token?: string; error?: string } = {};
      try {
        data = rawText ? (JSON.parse(rawText) as { token?: string; error?: string }) : {};
      } catch {
        data = {};
      }
      if (!res.ok || !data.token) {
        if (res.status === 404) {
          setAuthError('Admin API endpoint returned 404. Please redeploy the app with backend routes enabled.');
        } else {
          setAuthError(data.error || `Could not unlock Dev Portal (HTTP ${res.status}).`);
        }
        return;
      }
      setToken(data.token);
      setPinInput('');
      setConfirmPinInput('');
      setAuthStatus({ configured: true, source: isSetup ? 'setup' : authStatus?.source ?? 'env' });
    } catch {
      setAuthError('Network error while checking PIN.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLock = () => {
    if (token) {
      fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
    setToken(null);
    setPinInput('');
    setAuthError('');
    setFeedback(null);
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
    if (!token) return;
    setSubmitting(true);
    setFeedback(null);

    try {
      const payload = {
        name: formName.trim(),
        email: formEmail.trim(),
        tier: formTier,
        projectTitle: formProject.trim(),
        teamName: formTeam.trim(),
        issuedDate: formDate.trim() || DEFAULT_ISSUED_DATE,
      };

      const res = editingRecord
        ? await fetch(`/api/admin/certificates/${encodeURIComponent(editingRecord.id)}`, {
            method: 'PATCH',
            headers: authHeaders(),
            body: JSON.stringify(payload),
          })
        : await fetch('/api/admin/certificates', {
            method: 'POST',
            headers: authHeaders(),
            body: JSON.stringify(payload),
          });

      const data = await res.json();
      if (!res.ok) {
        showToast('err', data.error || 'Could not save entry.');
        return;
      }

      const saved: CertificateRecord = data.certificate;
      if (editingRecord) {
        setRecords((prev) => prev.map((r) => (r.id === saved.id ? saved : r)));
        showToast('ok', `Updated ${saved.name} (${saved.id}).`);
      } else {
        setRecords((prev) => [saved, ...prev]);
        setSelectedId(saved.id);
        showToast('ok', `Awarded ${TIER_SHORT_LABELS[saved.tier]} to ${saved.name} · ${saved.id}`);
      }
      if (data.stats) setStats(data.stats);
      setShowAddForm(false);
      setEditingRecord(null);
    } catch {
      showToast('err', 'Network error while saving entry.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleInlineTierChange = async (rec: CertificateRecord, nextTier: CertificateTier) => {
    if (!token || rec.tier === nextTier) return;
    try {
      const res = await fetch(`/api/admin/certificates/${encodeURIComponent(rec.id)}`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify({ tier: nextTier }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast('err', data.error || 'Could not update tier.');
        return;
      }
      setRecords((prev) => prev.map((r) => (r.id === rec.id ? data.certificate : r)));
      if (data.stats) setStats(data.stats);
      setSelectedId(rec.id);
      showToast('ok', `Updated ${rec.name} to ${TIER_SHORT_LABELS[nextTier]}.`);
    } catch {
      showToast('err', 'Failed to update tier.');
    }
  };

  const handleDelete = async (rec: CertificateRecord) => {
    if (!token) return;
    try {
      const res = await fetch(`/api/admin/certificates/${encodeURIComponent(rec.id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        showToast('err', data.error || 'Could not delete entry.');
        return;
      }
      setRecords((prev) => prev.filter((r) => r.id !== rec.id));
      if (data.stats) setStats(data.stats);
      if (selectedId === rec.id) setSelectedId(null);
      showToast('ok', `Removed ${rec.name}.`);
    } catch {
      showToast('err', 'Failed to delete entry.');
    }
  };

  const handleBulkImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || parsedBulkPreview.length === 0) return;

    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/certificates/bulk', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          rows: parsedBulkPreview,
          defaultTier: bulkDefaultTier,
          defaultIssuedDate: bulkDate.trim() || DEFAULT_ISSUED_DATE,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast('err', data.error || 'Bulk import failed.');
        return;
      }
      if (Array.isArray(data.certificates)) setRecords(data.certificates);
      if (data.stats) setStats(data.stats);
      setBulkText('');
      setShowBulkForm(false);
      showToast('ok', `Imported ${data.createdCount} certificate${data.createdCount === 1 ? '' : 's'}.`);
    } catch {
      showToast('err', 'Network error during bulk import.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportJson = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/admin/certificates/export', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'marina-winter-2027-certificates.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast('ok', 'Exported JSON backup.');
    } catch {
      showToast('err', 'Could not export backup.');
    }
  };

  const handleAddPartner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !partnerName.trim()) return;
    try {
      const res = await fetch('/api/admin/partners', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          name: partnerName.trim(),
          role: partnerRole.trim() || 'Partner',
          url: partnerUrl.trim(),
          logoUrl: partnerLogoUrl.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast('err', data.error || 'Could not add partner.');
        return;
      }
      setPartners(data.partners);
      setPartnerName('');
      setPartnerRole('Partner');
      setPartnerUrl('');
      setPartnerLogoUrl('');
      showToast('ok', `Added partner ${data.partner.name}.`);
    } catch {
      showToast('err', 'Failed to add partner.');
    }
  };

  const handleDeletePartner = async (id: string, name: string) => {
    if (!token) return;
    try {
      const res = await fetch(`/api/admin/partners/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) return;
      setPartners(data.partners);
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

  if (!token) {
    const isSetup = authStatus && !authStatus.configured;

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
            <h1 className="mw-headline text-[#141926]">
              {isSetup ? 'Set up Dev Portal PIN' : 'Dev Portal'}
            </h1>
            <p className="text-sm text-[#525d73]">
              {isSetup
                ? 'Create a PIN (4+ characters) to protect hackathon certificates and partners.'
                : 'Enter the organizer PIN to manage awards, emails, and partners.'}
            </p>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="dev-portal-pin"
                className="block text-xs font-bold uppercase tracking-wider text-[#525d73]"
              >
                {isSetup ? 'Create PIN' : 'Organizer PIN'}
              </label>
              <input
                id="dev-portal-pin"
                type="password"
                value={pinInput}
                onChange={(e) => {
                  setPinInput(e.target.value);
                  if (authError) setAuthError('');
                }}
                placeholder={isSetup ? 'At least 4 characters' : 'Enter PIN'}
                autoComplete={isSetup ? 'new-password' : 'current-password'}
                required
                className="w-full px-4 py-2.5 rounded-lg bg-[#f6fafe] border border-[#cfdced] text-[#141926] focus:outline-none focus:border-[#4f73f6] focus:bg-white font-mono tracking-widest"
              />
            </div>

            {isSetup && (
              <div className="space-y-1.5">
                <label
                  htmlFor="dev-portal-pin-confirm"
                  className="block text-xs font-bold uppercase tracking-wider text-[#525d73]"
                >
                  Confirm PIN
                </label>
                <input
                  id="dev-portal-pin-confirm"
                  type="password"
                  value={confirmPinInput}
                  onChange={(e) => {
                    setConfirmPinInput(e.target.value);
                    if (authError) setAuthError('');
                  }}
                  placeholder="Re-enter PIN"
                  autoComplete="new-password"
                  required
                  className="w-full px-4 py-2.5 rounded-lg bg-[#f6fafe] border border-[#cfdced] text-[#141926] focus:outline-none focus:border-[#4f73f6] focus:bg-white font-mono tracking-widest"
                />
              </div>
            )}

            {authError && (
              <p role="alert" className="text-sm font-semibold text-[#ec3750]">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full mw-btn-primary disabled:opacity-60"
            >
              <Lock className="w-4 h-4" />
              <span>{authLoading ? 'Checking...' : isSetup ? 'Save & Open' : 'Unlock'}</span>
            </button>
          </form>
        </div>
      </section>
    );
  }

  return (
    <section className="relative py-10 sm:py-14 min-h-[75vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Top Bar */}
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
                Manage hackathon certificates and partners.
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
              onClick={handleExportJson}
              className="mw-btn-outline !py-1.5 !px-3 text-xs whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export</span>
            </button>
            <button
              type="button"
              onClick={handleLock}
              className="mw-btn-outline !py-1.5 !px-3 text-xs whitespace-nowrap"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Lock</span>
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
              {partners.map((p) => (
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
              ))}
            </div>
          </div>
        ) : (
          <>
            {/* Summary Counters */}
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

            {/* Action Toolbar */}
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
                        ? 'Add entrants or import a CSV list to issue verifiable IDs.'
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
                <div className="overflow-hidden rounded-xl border border-[#dfe8f3] bg-white shadow-md">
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
