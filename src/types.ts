export type CertificateTier = 'participant' | 'top10' | 'first_place';

export interface PublicCertificate {
  id: string;
  name: string;
  tier: CertificateTier;
  projectTitle: string;
  teamName: string;
  issuedDate: string;
  claimedAt: string | null;
}

export interface CertificateRecord extends PublicCertificate {
  email: string;
  createdAt: string;
  updatedAt: string;
}

export interface CertificateStats {
  total: number;
  firstPlace: number;
  top10: number;
  participant: number;
  claimed: number;
}

export interface AdminStatusResponse {
  configured: boolean;
  source: 'env' | 'setup' | 'none';
}

export interface BulkImportRow {
  name: string;
  email: string;
  tier?: CertificateTier;
  projectTitle?: string;
  teamName?: string;
  issuedDate?: string;
}

export interface HackathonPartner {
  id: string;
  name: string;
  role: string;
  url: string;
  logoUrl?: string;
}

export interface LiveHackathonData {
  live: boolean;
  syncedAt: string;
  id: number;
  title: string;
  location: string;
  openState: string;
  timeLeft: string;
  submissionPeriod: string;
  themes: string[];
  prizeAmount: string;
  prizesCounts: { cash: number; other: number };
  registrationsCount: number;
  organizationName: string;
  winnersAnnounced: boolean;
  url: string;
  rulesUrl: string;
  participantsUrl: string;
  startSubmissionUrl: string;
  galleryUrl: string;
  thumbnailUrl: string;
  partners: HackathonPartner[];
}

export const TIER_LABELS: Record<CertificateTier, string> = {
  first_place: '1st Overall Place Award',
  top10: 'Top 10 Recognition Award',
  participant: 'Official Participant Certificate',
};

export const TIER_SHORT_LABELS: Record<CertificateTier, string> = {
  first_place: '1st Place',
  top10: 'Top 10',
  participant: 'Participant',
};
