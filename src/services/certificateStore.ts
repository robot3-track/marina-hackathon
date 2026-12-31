import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  deleteDoc,
  where,
  writeBatch,
  Timestamp,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  CertificateRecord,
  CertificateStats,
  CertificateTier,
  HackathonPartner,
  PublicCertificate,
} from '../types';

export const ALLOWED_ADMIN_EMAILS = [
  'yohanyinyuchang@gmail.com',
  'yohanychang@gmail.com',
  'waynechangfamily@gmail.com',
] as const;
export const DEFAULT_ISSUED_DATE = 'March 28, 2027';

const ID_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CERT_ID_PATTERN = /^[a-zA-Z0-9_-]{5,64}$/;
const PARTNER_ID_PATTERN = /^[a-zA-Z0-9_-]{2,80}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return email.length >= 3 && email.length <= 254 && EMAIL_PATTERN.test(email);
}

export function sanitizeText(raw: string, maxLen: number): string {
  return raw.trim().slice(0, maxLen);
}

export function isSafeHttpUrl(url: string): boolean {
  if (!url) return true;
  if (url.length > 300) return false;
  if (url.startsWith('/')) return true;
  return /^https?:\/\//i.test(url);
}

export async function hashEmail(rawEmail: string): Promise<string> {
  const normalized = normalizeEmail(rawEmail);
  const data = new TextEncoder().encode(normalized);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function generateCertificateId(existingIds: Set<string>): string {
  for (let attempt = 0; attempt < 100; attempt++) {
    const bytes = new Uint8Array(8);
    crypto.getRandomValues(bytes);
    let chars = '';
    for (let i = 0; i < 8; i++) {
      chars += ID_ALPHABET[bytes[i] % ID_ALPHABET.length];
    }
    const id = `MWSC-2027-${chars.slice(0, 4)}-${chars.slice(4, 8)}`;
    if (!existingIds.has(id)) return id;
  }
  throw new Error('Could not generate a unique certificate ID.');
}

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return '';
}

function toNullableIso(val: unknown): string | null {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string' && val.length > 0) return val;
  return null;
}

export function computeCertificateStats(records: CertificateRecord[]): CertificateStats {
  let firstPlace = 0;
  let top10 = 0;
  let participant = 0;
  let claimed = 0;
  for (const r of records) {
    if (r.tier === 'first_place') firstPlace++;
    else if (r.tier === 'top10') top10++;
    else participant++;
    if (r.claimedAt) claimed++;
  }
  return {
    total: records.length,
    firstPlace,
    top10,
    participant,
    claimed,
  };
}

export async function checkCurrentUserIsAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified || !user.email) return false;
  const usedGoogle = user.providerData?.some((p) => p.providerId === 'google.com') ?? false;
  if (!usedGoogle) return false;
  return (ALLOWED_ADMIN_EMAILS as readonly string[]).includes(user.email.toLowerCase());
}

export async function verifyCertificateById(
  rawId: string
): Promise<{ valid: boolean; certificate?: PublicCertificate; error?: string }> {
  const cleaned = rawId.trim().toUpperCase();
  if (!cleaned || !CERT_ID_PATTERN.test(cleaned)) {
    return { valid: false, error: 'Please enter a valid certificate ID (e.g., MWSC-2027-XXXX-XXXX).' };
  }

  const path = `certificates/${cleaned}`;
  try {
    const snap = await getDoc(doc(db, 'certificates', cleaned));
    if (!snap.exists()) {
      return {
        valid: false,
        error:
          'No certificate matching this ID was found in the official Marina Winter STEM Challenge 2027 registry.',
      };
    }
    const data = snap.data();
    return {
      valid: true,
      certificate: {
        id: String(data.id ?? cleaned),
        name: String(data.name ?? ''),
        tier: (data.tier as CertificateTier) ?? 'participant',
        projectTitle: String(data.projectTitle ?? ''),
        teamName: String(data.teamName ?? ''),
        issuedDate: String(data.issuedDate ?? DEFAULT_ISSUED_DATE),
        claimedAt: toNullableIso(data.claimedAt),
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function claimCertificateByEmail(
  rawEmail: string
): Promise<{ found: boolean; certificate?: PublicCertificate; error?: string }> {
  const email = normalizeEmail(rawEmail);
  if (!isValidEmail(email)) {
    return { found: false, error: 'Please enter a valid email address.' };
  }

  const emailHash = await hashEmail(email);
  const claimPath = `certificateClaims/${emailHash}`;

  let claimData: Record<string, unknown>;
  try {
    const snap = await getDoc(doc(db, 'certificateClaims', emailHash));
    if (!snap.exists()) {
      return {
        found: false,
        error:
          'We could not find a certificate assigned to that email yet. Check that you used the email from your Devpost submission, or contact yohanychang@gmail.com.',
      };
    }
    claimData = snap.data() as Record<string, unknown>;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, claimPath);
  }

  const certId = String(claimData.certId ?? '');
  let claimedAtIso = toNullableIso(claimData.claimedAt);

  if (!claimedAtIso && CERT_ID_PATTERN.test(certId)) {
    const batch = writeBatch(db);
    batch.update(doc(db, 'certificateClaims', emailHash), {
      claimedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'certificates', certId), {
      claimedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    try {
      await batch.commit();
      claimedAtIso = new Date().toISOString();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, claimPath);
    }
  }

  return {
    found: true,
    certificate: {
      id: certId,
      name: String(claimData.name ?? ''),
      tier: (claimData.tier as CertificateTier) ?? 'participant',
      projectTitle: String(claimData.projectTitle ?? ''),
      teamName: String(claimData.teamName ?? ''),
      issuedDate: String(claimData.issuedDate ?? DEFAULT_ISSUED_DATE),
      claimedAt: claimedAtIso,
    },
  };
}

export async function loadAllAdminCertificates(): Promise<{
  certificates: CertificateRecord[];
  stats: CertificateStats;
}> {
  try {
    const [adminSnap, publicSnap] = await Promise.all([
      getDocs(query(collection(db, 'adminCertificates'), limit(500))),
      getDocs(query(collection(db, 'certificates'), limit(500))),
    ]);

    const liveClaimedMap = new Map<string, string | null>();
    publicSnap.forEach((docSnap) => {
      const d = docSnap.data();
      liveClaimedMap.set(docSnap.id, toNullableIso(d.claimedAt));
    });

    const records: CertificateRecord[] = adminSnap.docs.map((docSnap) => {
      const d = docSnap.data();
      const id = String(d.id ?? docSnap.id);
      const liveClaimed = liveClaimedMap.has(id)
        ? liveClaimedMap.get(id) ?? null
        : toNullableIso(d.claimedAt);
      return {
        id,
        name: String(d.name ?? ''),
        email: String(d.email ?? ''),
        tier: (d.tier as CertificateTier) ?? 'participant',
        projectTitle: String(d.projectTitle ?? ''),
        teamName: String(d.teamName ?? ''),
        issuedDate: String(d.issuedDate ?? DEFAULT_ISSUED_DATE),
        claimedAt: liveClaimed,
        createdAt: toIsoString(d.createdAt),
        updatedAt: toIsoString(d.updatedAt),
      };
    });

    records.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    return { certificates: records, stats: computeCertificateStats(records) };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'adminCertificates');
  }
}

export async function createAdminCertificate(
  input: {
    name: string;
    email: string;
    tier: CertificateTier;
    projectTitle: string;
    teamName: string;
    issuedDate: string;
  },
  existingRecords: CertificateRecord[]
): Promise<CertificateRecord> {
  const name = sanitizeText(input.name, 120);
  const email = normalizeEmail(input.email);
  const projectTitle = sanitizeText(input.projectTitle, 160);
  const teamName = sanitizeText(input.teamName, 120);
  const issuedDate = sanitizeText(input.issuedDate, 60) || DEFAULT_ISSUED_DATE;

  if (!name) throw new Error('Recipient full name is required.');
  if (!isValidEmail(email)) throw new Error('A valid recipient email address is required.');
  if (existingRecords.some((r) => r.email.toLowerCase() === email)) {
    throw new Error('A certificate is already assigned to that email address.');
  }

  const emailHash = await hashEmail(email);
  const existingIds = new Set(existingRecords.map((r) => r.id.toUpperCase()));
  const id = generateCertificateId(existingIds);

  const batch = writeBatch(db);
  batch.set(doc(db, 'certificates', id), {
    id,
    name,
    tier: input.tier,
    projectTitle,
    teamName,
    issuedDate,
    claimedAt: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'certificateClaims', emailHash), {
    certId: id,
    name,
    tier: input.tier,
    projectTitle,
    teamName,
    issuedDate,
    claimedAt: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'adminCertificates', id), {
    id,
    name,
    email,
    emailHash,
    tier: input.tier,
    projectTitle,
    teamName,
    issuedDate,
    claimedAt: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `adminCertificates/${id}`);
  }

  const nowIso = new Date().toISOString();
  return {
    id,
    name,
    email,
    tier: input.tier,
    projectTitle,
    teamName,
    issuedDate,
    claimedAt: null,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export async function bulkImportAdminCertificates(
  rows: Array<{
    name: string;
    email: string;
    tier: CertificateTier;
    projectTitle: string;
    teamName: string;
  }>,
  existingRecords: CertificateRecord[],
  defaultIssuedDate: string
): Promise<{ createdCount: number; skippedCount: number }> {
  const existingEmails = new Set(existingRecords.map((r) => r.email.toLowerCase()));
  const existingIds = new Set(existingRecords.map((r) => r.id.toUpperCase()));
  const issuedDate = sanitizeText(defaultIssuedDate, 60) || DEFAULT_ISSUED_DATE;

  const toCreate: Array<{
    id: string;
    name: string;
    email: string;
    emailHash: string;
    tier: CertificateTier;
    projectTitle: string;
    teamName: string;
  }> = [];
  let skippedCount = 0;

  for (const row of rows) {
    const name = sanitizeText(row.name, 120);
    const email = normalizeEmail(row.email);
    if (!name || !isValidEmail(email)) continue;
    if (existingEmails.has(email)) {
      skippedCount++;
      continue;
    }
    const id = generateCertificateId(existingIds);
    const emailHash = await hashEmail(email);
    existingEmails.add(email);
    existingIds.add(id);
    toCreate.push({
      id,
      name,
      email,
      emailHash,
      tier: row.tier,
      projectTitle: sanitizeText(row.projectTitle, 160),
      teamName: sanitizeText(row.teamName, 120),
    });
  }

  // Keep each batch <= 150 certs (450 writes < Firestore 500-write batch cap)
  const chunkSize = 150;
  for (let i = 0; i < toCreate.length; i += chunkSize) {
    const chunk = toCreate.slice(i, i + chunkSize);
    const batch = writeBatch(db);
    for (const item of chunk) {
      batch.set(doc(db, 'certificates', item.id), {
        id: item.id,
        name: item.name,
        tier: item.tier,
        projectTitle: item.projectTitle,
        teamName: item.teamName,
        issuedDate,
        claimedAt: null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'certificateClaims', item.emailHash), {
        certId: item.id,
        name: item.name,
        tier: item.tier,
        projectTitle: item.projectTitle,
        teamName: item.teamName,
        issuedDate,
        claimedAt: null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'adminCertificates', item.id), {
        id: item.id,
        name: item.name,
        email: item.email,
        emailHash: item.emailHash,
        tier: item.tier,
        projectTitle: item.projectTitle,
        teamName: item.teamName,
        issuedDate,
        claimedAt: null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'adminCertificates');
    }
  }

  return { createdCount: toCreate.length, skippedCount };
}

export async function updateAdminCertificate(
  current: CertificateRecord,
  updates: {
    name?: string;
    email?: string;
    tier?: CertificateTier;
    projectTitle?: string;
    teamName?: string;
    issuedDate?: string;
  },
  allRecords: CertificateRecord[]
): Promise<CertificateRecord> {
  const name = sanitizeText(updates.name ?? current.name, 120);
  const email = normalizeEmail(updates.email ?? current.email);
  const tier = updates.tier ?? current.tier;
  const projectTitle = sanitizeText(updates.projectTitle ?? current.projectTitle, 160);
  const teamName = sanitizeText(updates.teamName ?? current.teamName, 120);
  const issuedDate = sanitizeText(updates.issuedDate ?? current.issuedDate, 60) || DEFAULT_ISSUED_DATE;

  if (!name) throw new Error('Recipient name cannot be empty.');
  if (!isValidEmail(email)) throw new Error('Please provide a valid email address.');
  if (allRecords.some((r) => r.id !== current.id && r.email.toLowerCase() === email)) {
    throw new Error('Another certificate is already assigned to that email address.');
  }

  const oldEmailHash = await hashEmail(current.email);
  const newEmailHash = await hashEmail(email);
  const claimedAtVal = current.claimedAt ? Timestamp.fromDate(new Date(current.claimedAt)) : null;

  const batch = writeBatch(db);
  batch.update(doc(db, 'certificates', current.id), {
    name,
    tier,
    projectTitle,
    teamName,
    issuedDate,
    claimedAt: claimedAtVal,
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'adminCertificates', current.id), {
    name,
    email,
    emailHash: newEmailHash,
    tier,
    projectTitle,
    teamName,
    issuedDate,
    claimedAt: claimedAtVal,
    updatedAt: serverTimestamp(),
  });

  if (oldEmailHash !== newEmailHash) {
    batch.delete(doc(db, 'certificateClaims', oldEmailHash));
    batch.set(doc(db, 'certificateClaims', newEmailHash), {
      certId: current.id,
      name,
      tier,
      projectTitle,
      teamName,
      issuedDate,
      claimedAt: claimedAtVal,
      createdAt: current.createdAt ? Timestamp.fromDate(new Date(current.createdAt)) : serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.update(doc(db, 'certificateClaims', oldEmailHash), {
      name,
      tier,
      projectTitle,
      teamName,
      issuedDate,
      claimedAt: claimedAtVal,
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `adminCertificates/${current.id}`);
  }

  return {
    ...current,
    name,
    email,
    tier,
    projectTitle,
    teamName,
    issuedDate,
    updatedAt: new Date().toISOString(),
  };
}

export async function deleteAdminCertificate(record: CertificateRecord): Promise<void> {
  const emailHash = await hashEmail(record.email);
  const batch = writeBatch(db);
  batch.delete(doc(db, 'certificates', record.id));
  batch.delete(doc(db, 'certificateClaims', emailHash));
  batch.delete(doc(db, 'adminCertificates', record.id));
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `adminCertificates/${record.id}`);
  }
}

export async function loadPublicPartners(): Promise<HackathonPartner[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'partners'), where('publicVisible', '==', true), limit(50))
    );
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      const id = String(d.id ?? docSnap.id);
      const name = String(d.name ?? '');
      const rawLogo = String(d.logoUrl ?? '');
      const isCognita =
        id.toLowerCase().includes('cognita') ||
        name.toLowerCase().includes('cognita');
      const logoUrl =
        isCognita || rawLogo === '/cognita-solutions-logo.svg'
          ? '/assets/aistudio/9e9c4097b_logo__1__e1056cda.png'
          : rawLogo;
      return {
        id,
        name,
        role: String(d.role ?? 'Partner'),
        url: String(d.url ?? ''),
        logoUrl,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'partners');
  }
}

export async function savePartner(input: {
  id?: string;
  name: string;
  role: string;
  url: string;
  logoUrl: string;
}): Promise<HackathonPartner> {
  const name = sanitizeText(input.name, 100);
  const role = sanitizeText(input.role, 80) || 'Partner';
  const url = sanitizeText(input.url, 300);
  const logoUrl = sanitizeText(input.logoUrl, 300);

  if (!name) throw new Error('Partner name is required.');
  if (!isSafeHttpUrl(url) || !isSafeHttpUrl(logoUrl)) {
    throw new Error('URLs must use https://, http://, or a local / path.');
  }

  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  const suffix = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  const id = input.id && PARTNER_ID_PATTERN.test(input.id) ? input.id : `partner-${suffix}`;

  try {
    await setDoc(doc(db, 'partners', id), {
      id,
      name,
      role,
      url: url || 'https://marina-stem-winter-2027.devpost.com/',
      logoUrl,
      publicVisible: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `partners/${id}`);
  }

  return {
    id,
    name,
    role,
    url: url || 'https://marina-stem-winter-2027.devpost.com/',
    logoUrl,
  };
}

export async function removePartner(id: string): Promise<void> {
  if (!PARTNER_ID_PATTERN.test(id)) return;
  try {
    await deleteDoc(doc(db, 'partners', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `partners/${id}`);
  }
}

export async function seedPartnersBatch(partners: HackathonPartner[]): Promise<void> {
  const batch = writeBatch(db);
  for (const p of partners.slice(0, 10)) {
    if (!PARTNER_ID_PATTERN.test(p.id)) continue;
    batch.set(doc(db, 'partners', p.id), {
      id: p.id,
      name: sanitizeText(p.name, 100),
      role: sanitizeText(p.role, 80) || 'Partner',
      url: isSafeHttpUrl(p.url) ? p.url.slice(0, 300) : 'https://marina-stem-winter-2027.devpost.com/',
      logoUrl: p.logoUrl && isSafeHttpUrl(p.logoUrl) ? p.logoUrl.slice(0, 300) : '',
      publicVisible: true,
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'partners');
  }
}
