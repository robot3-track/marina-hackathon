import { jsPDF } from 'jspdf';
import { CertificateTier, PublicCertificate, TIER_LABELS } from '../types';

export const CERT_WIDTH = 2200;
export const CERT_HEIGHT = 1700;

const imageCache = new Map<string, Promise<HTMLImageElement | null>>();

function loadImage(src: string): Promise<HTMLImageElement | null> {
  const existing = imageCache.get(src);
  if (existing) return existing;

  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });

  imageCache.set(src, promise);
  return promise;
}

function drawImageContain(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  cx: number,
  cy: number,
  maxW: number,
  maxH: number,
  alpha = 1
) {
  const scale = Math.min(maxW / img.width, maxH / img.height);
  const w = img.width * scale;
  const h = img.height * scale;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, cx - w / 2, cy - h / 2, w, h);
  ctx.restore();
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function fitTextFontSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  startSize: number,
  minSize: number,
  fontSpec: (size: number) => string
): number {
  let size = startSize;
  while (size > minSize) {
    ctx.font = fontSpec(size);
    if (ctx.measureText(text).width <= maxWidth) return size;
    size -= 2;
  }
  return minSize;
}

/**
 * Draws delicate stippled dot snowflakes inspired directly by the official
 * Marina Hackathon Winter 2027 banners.
 */
function drawStippledSnowflake(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  rotationRad: number,
  color: string,
  alpha: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotationRad);
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;

  const arms = 6;
  const dotSpacing = Math.max(8, radius * 0.095);

  for (let a = 0; a < arms; a++) {
    ctx.save();
    ctx.rotate((a * Math.PI * 2) / arms);

    // Main crystalline spine dots
    for (let r = dotSpacing; r <= radius; r += dotSpacing) {
      const dotR = Math.max(2.2, (1 - r / (radius * 1.45)) * (radius * 0.028));
      ctx.beginPath();
      ctx.arc(0, -r, dotR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Two symmetric side branch clusters
    const branches = [
      { pos: radius * 0.42, len: radius * 0.34 },
      { pos: radius * 0.72, len: radius * 0.24 },
    ];
    for (const br of branches) {
      for (const dir of [-1, 1]) {
        const angle = dir * 0.92;
        for (let s = dotSpacing; s <= br.len; s += dotSpacing) {
          const bx = Math.sin(angle) * s;
          const by = -br.pos - Math.cos(angle) * s;
          const dotR = Math.max(1.8, (1 - s / (br.len * 1.5)) * (radius * 0.021));
          ctx.beginPath();
          ctx.arc(bx, by, dotR, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    ctx.restore();
  }

  // Center crystal ring
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.045, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawWinterSnowflakeFrame(ctx: CanvasRenderingContext2D) {
  const snowflakes = [
    // Top edge snowflakes
    { x: 145, y: 120, r: 195, rot: 0.2, c: '#79c9ed', a: 0.36 },
    { x: 390, y: 40, r: 155, rot: 0.55, c: '#9fd8f2', a: 0.32 },
    { x: 645, y: -15, r: 125, rot: 0.1, c: '#8bd0f0', a: 0.26 },
    { x: 960, y: -28, r: 110, rot: 0.4, c: '#a6dcf4', a: 0.22 },
    { x: 1245, y: -18, r: 115, rot: 0.28, c: '#9fd8f2', a: 0.22 },
    { x: 1555, y: -20, r: 130, rot: 0.65, c: '#8bd0f0', a: 0.26 },
    { x: 1835, y: 38, r: 160, rot: 0.18, c: '#79c9ed', a: 0.32 },
    { x: 2075, y: 130, r: 205, rot: 0.48, c: '#6ec4eb', a: 0.38 },
    // Soft side accents
    { x: -18, y: 430, r: 135, rot: 0.35, c: '#a8dff5', a: 0.2 },
    { x: 2218, y: 440, r: 135, rot: 0.62, c: '#a8dff5', a: 0.2 },
    // Bottom edge snowflakes
    { x: 140, y: 1585, r: 210, rot: 0.42, c: '#6ec4eb', a: 0.38 },
    { x: 435, y: 1665, r: 165, rot: 0.14, c: '#8bd0f0', a: 0.3 },
    { x: 745, y: 1710, r: 125, rot: 0.52, c: '#a6dcf4', a: 0.24 },
    { x: 1475, y: 1705, r: 135, rot: 0.22, c: '#a6dcf4', a: 0.24 },
    { x: 1785, y: 1665, r: 170, rot: 0.6, c: '#79c9ed', a: 0.32 },
    { x: 2070, y: 1575, r: 215, rot: 0.3, c: '#6ec4eb', a: 0.38 },
  ];

  for (const s of snowflakes) {
    drawStippledSnowflake(ctx, s.x, s.y, s.r, s.rot, s.c, s.a);
  }
}

interface TierTheme {
  label: string;
  subline: string;
  accent: string;
  borderOuter: string;
  borderInner: string;
  sealRing: string;
  badgeFill: string;
  badgeText: string;
}

const TIER_THEMES: Record<CertificateTier, TierTheme> = {
  first_place: {
    label: '1st Overall Place Award',
    subline: 'Grand Winner  ·  $25 eAmazon Giftcard Recipient',
    accent: '#c99700',
    borderOuter: 'rgba(229, 184, 24, 0.72)',
    borderInner: 'rgba(79, 115, 246, 0.36)',
    sealRing: '#d9a716',
    badgeFill: 'rgba(246, 214, 59, 0.18)',
    badgeText: '#856404',
  },
  top10: {
    label: 'Top 10 Recognition Award',
    subline: 'Honored Among the Top Ten Submissions Worldwide',
    accent: '#3e63dd',
    borderOuter: 'rgba(79, 115, 246, 0.62)',
    borderInner: 'rgba(110, 196, 235, 0.55)',
    sealRing: '#4f73f6',
    badgeFill: 'rgba(79, 115, 246, 0.1)',
    badgeText: '#2f4fd0',
  },
  participant: {
    label: 'Official Participant Certificate',
    subline: 'Verified Valid Submission  ·  January 1 – March 20, 2027',
    accent: '#4f73f6',
    borderOuter: 'rgba(110, 196, 235, 0.72)',
    borderInner: 'rgba(79, 115, 246, 0.28)',
    sealRing: '#68b9e6',
    badgeFill: 'rgba(121, 201, 237, 0.16)',
    badgeText: '#235e86',
  },
};

export function sanitizeCertificateFilename(name: string): string {
  const clean = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return clean || 'participant';
}

export async function renderCertificateToCanvas(
  canvas: HTMLCanvasElement,
  certificate: PublicCertificate
): Promise<void> {
  if (typeof document !== 'undefined' && document.fonts) {
    try {
      await Promise.all([
        document.fonts.load('700 64px "Google Sans Flex"'),
        document.fonts.load('800 84px "Google Sans Flex"'),
        document.fonts.load('600 40px "Cormorant Garamond"'),
        document.fonts.load('700 96px "Cormorant Garamond"'),
        document.fonts.load('400 86px "Great Vibes"'),
        document.fonts.load('600 28px "JetBrains Mono"'),
      ]);
      await document.fonts.ready;
    } catch {
      // Fallback cleanly to system fonts if offline
    }
  }

  canvas.width = CERT_WIDTH;
  canvas.height = CERT_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const [hcMarinaLogo, marinaLogo] = await Promise.all([
    loadImage('/hackclub-marina-logo.png'),
    loadImage('/marina-hs-logo-transparent.png'),
  ]);

  const theme = TIER_THEMES[certificate.tier] ?? TIER_THEMES.participant;

  const displaySans = '"Google Sans Flex", "Plus Jakarta Sans", system-ui, sans-serif';
  const formalSerif = '"Cormorant Garamond", Georgia, "Times New Roman", serif';
  const signatureFont = '"Great Vibes", "Snell Roundhand", "Brush Script MT", cursive';
  const monoFont = '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';

  const inkDark = '#171a24';
  const inkMuted = '#444b5e';
  const centerX = CERT_WIDTH / 2;

  // 1. Crisp pure white winter banner canvas with subtle icy wash
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, CERT_WIDTH, CERT_HEIGHT);

  const frostWash = ctx.createRadialGradient(centerX, CERT_HEIGHT / 2, 260, centerX, CERT_HEIGHT / 2, 1450);
  frostWash.addColorStop(0, 'rgba(255, 255, 255, 1)');
  frostWash.addColorStop(0.7, 'rgba(244, 250, 255, 0.55)');
  frostWash.addColorStop(1, 'rgba(224, 242, 254, 0.6)');
  ctx.fillStyle = frostWash;
  ctx.fillRect(0, 0, CERT_WIDTH, CERT_HEIGHT);

  // 2. Stippled snowflake framing matching the official banners
  drawWinterSnowflakeFrame(ctx);

  // 3. Clean double architectural frame (respecting inner quiet zone)
  ctx.save();
  ctx.strokeStyle = theme.borderOuter;
  ctx.lineWidth = 4;
  drawRoundedRect(ctx, 74, 74, CERT_WIDTH - 148, CERT_HEIGHT - 148, 28);
  ctx.stroke();

  ctx.strokeStyle = theme.borderInner;
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, 96, 96, CERT_WIDTH - 192, CERT_HEIGHT - 192, 18);
  ctx.stroke();
  ctx.restore();

  // 4. Top Hack Club Marina Header Lockup (matching banner proportions)
  const lockupY = 202;
  ctx.font = `800 40px ${displaySans}`;
  const hcLabel = 'HACK CLUB';
  const hcLabelW = ctx.measureText(hcLabel).width;
  const iconSize = 86;
  const gap = 24;
  const totalLockupW = iconSize + gap + hcLabelW;
  const lockupStartX = centerX - totalLockupW / 2;

  if (hcMarinaLogo) {
    drawImageContain(ctx, hcMarinaLogo, lockupStartX + iconSize / 2, lockupY, iconSize, iconSize, 1);
  }
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ec3750';
  ctx.font = `800 40px ${displaySans}`;
  ctx.fillText(hcLabel, lockupStartX + iconSize + gap, lockupY + 2);

  // 5. Banner Headline: MARINA HACKATHON + WINTER 2027
  ctx.textAlign = 'center';
  ctx.save();
  ctx.shadowColor = 'rgba(79, 115, 246, 0.22)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = '#4f73f6';
  ctx.font = `800 94px ${displaySans}`;
  ctx.fillText('MARINA HACKATHON', centerX, 326);
  ctx.restore();

  ctx.fillStyle = '#e5be1a';
  ctx.font = `800 40px ${displaySans}`;
  ctx.fillText('WINTER 2027', centerX, 412);

  // 6. Award Tier Headline Strip (clean border + soft tint)
  const tierText = (TIER_LABELS[certificate.tier] || theme.label).toUpperCase();
  ctx.font = `700 28px ${displaySans}`;
  const pillW = Math.min(1040, Math.max(560, ctx.measureText(tierText).width + 110));
  const pillH = 62;
  const pillY = 468;

  ctx.save();
  drawRoundedRect(ctx, centerX - pillW / 2, pillY, pillW, pillH, 12);
  ctx.fillStyle = theme.badgeFill;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = theme.borderOuter;
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = theme.badgeText;
  ctx.font = `800 27px ${displaySans}`;
  ctx.fillText(tierText, centerX, pillY + pillH / 2 + 1);

  // 7. Presented To & Recipient Name
  ctx.fillStyle = inkMuted;
  ctx.font = `italic 500 42px ${formalSerif}`;
  ctx.fillText('Proudly presented to', centerX, 594);

  const displayName = certificate.name.trim() || 'Participant Name';
  const nameSize = fitTextFontSize(
    ctx,
    displayName,
    1580,
    118,
    56,
    (sz) => `700 ${sz}px ${formalSerif}`
  );
  ctx.fillStyle = inkDark;
  ctx.font = `700 ${nameSize}px ${formalSerif}`;
  ctx.fillText(displayName, centerX, 718);

  // Accent hairline under recipient name
  const lineW = Math.min(1200, Math.max(520, ctx.measureText(displayName).width + 100));
  ctx.strokeStyle = theme.accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(centerX - lineW / 2, 790);
  ctx.lineTo(centerX + lineW / 2, 790);
  ctx.stroke();

  // 8. Recognition Prose + Optional Project / Team Metadata
  ctx.fillStyle = inkMuted;
  ctx.font = `500 34px ${displaySans}`;
  ctx.fillText(
    'in recognition of their contribution to the Marina Winter STEM Challenge 2027,',
    centerX,
    866
  );

  ctx.fillStyle = inkMuted;
  ctx.font = `500 32px ${displaySans}`;
  ctx.fillText(theme.subline, centerX, 922);

  const details: string[] = [];
  if (certificate.projectTitle?.trim()) {
    details.push(`Project: ${certificate.projectTitle.trim()}`);
  }
  if (certificate.teamName?.trim()) {
    details.push(`Team: ${certificate.teamName.trim()}`);
  }
  if (details.length > 0) {
    const detailLine = details.join('   ·   ');
    const detailSize = fitTextFontSize(
      ctx,
      detailLine,
      1600,
      30,
      21,
      (sz) => `600 ${sz}px ${displaySans}`
    );
    ctx.fillStyle = '#252b3b';
    ctx.font = `600 ${detailSize}px ${displaySans}`;
    ctx.fillText(detailLine, centerX, 996);
  }

  // 9. Bottom Signature, Center Seal & Issued Details Row
  const leftX = 515;
  const rightX = CERT_WIDTH - 515;
  const sigRuleY = 1265;

  // Left: Organizer / Judge Signature
  const sigName = 'Yohan Chang';
  ctx.save();
  ctx.translate(leftX, sigRuleY - 40);
  ctx.rotate(-0.04);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#182442';
  ctx.font = `400 88px ${signatureFont}`;
  ctx.fillText(sigName, 0, 0);
  ctx.restore();

  ctx.strokeStyle = 'rgba(23, 26, 36, 0.55)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(leftX - 245, sigRuleY);
  ctx.lineTo(leftX + 245, sigRuleY);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = inkDark;
  ctx.font = `700 28px ${displaySans}`;
  ctx.fillText('Yohan Chang', leftX, sigRuleY + 40);

  ctx.fillStyle = inkMuted;
  ctx.font = `500 22px ${displaySans}`;
  ctx.fillText('Hack Club Marina President · Lead Judge', leftX, sigRuleY + 76);

  // Center: Winter Emblem Seal
  ctx.save();
  ctx.beginPath();
  ctx.arc(centerX, 1245, 98, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = theme.sealRing;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(centerX, 1245, 84, 0, Math.PI * 2);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(79, 115, 246, 0.35)';
  ctx.stroke();
  ctx.restore();

  if (hcMarinaLogo) {
    drawImageContain(ctx, hcMarinaLogo, centerX, 1245, 112, 112, 1);
  }

  // Right: Issued Date & Host Chapter
  const issuedDateText = certificate.issuedDate?.trim() || 'March 28, 2027';
  ctx.textAlign = 'center';
  ctx.fillStyle = inkDark;
  ctx.font = `700 32px ${displaySans}`;
  ctx.fillText(issuedDateText, rightX, sigRuleY - 40);

  ctx.strokeStyle = 'rgba(23, 26, 36, 0.55)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(rightX - 245, sigRuleY);
  ctx.lineTo(rightX + 245, sigRuleY);
  ctx.stroke();

  const chapterRowY = sigRuleY + 42;
  if (marinaLogo) {
    drawImageContain(ctx, marinaLogo, rightX - 155, chapterRowY, 44, 44, 0.95);
    ctx.fillStyle = inkDark;
    ctx.font = `700 26px ${displaySans}`;
    ctx.textAlign = 'left';
    ctx.fillText('Marina High School', rightX - 122, chapterRowY + 1);
  } else {
    ctx.fillStyle = inkDark;
    ctx.font = `700 26px ${displaySans}`;
    ctx.fillText('Marina High School', rightX, chapterRowY + 1);
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = inkMuted;
  ctx.font = `500 22px ${displaySans}`;
  ctx.fillText('Huntington Beach, CA · Online Challenge', rightX, sigRuleY + 76);

  // 10. Official Verification ID Footer Strip
  const barY = 1458;
  ctx.save();
  ctx.fillStyle = 'rgba(79, 115, 246, 0.06)';
  drawRoundedRect(ctx, 210, barY, CERT_WIDTH - 420, 74, 12);
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(79, 115, 246, 0.25)';
  ctx.stroke();
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#2c3d7a';
  ctx.font = `600 24px ${monoFont}`;
  ctx.fillText(
    `CERTIFICATE ID: ${certificate.id}   ·   VERIFY AT: hackathon.marinahackclub.com`,
    centerX,
    barY + 38
  );
}

export async function exportCertificatePdf(certificate: PublicCertificate): Promise<void> {
  const offscreen = document.createElement('canvas');
  await renderCertificateToCanvas(offscreen, certificate);
  const dataUrl = offscreen.toDataURL('image/png');

  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'in',
    format: 'letter',
    compress: true,
  });

  pdf.addImage(dataUrl, 'PNG', 0, 0, 11, 8.5, undefined, 'FAST');
  const file = `marina-hackathon-winter-2027-${sanitizeCertificateFilename(certificate.name)}-${certificate.id}.pdf`;
  pdf.save(file);
}

export async function exportCertificatePng(certificate: PublicCertificate): Promise<void> {
  const offscreen = document.createElement('canvas');
  await renderCertificateToCanvas(offscreen, certificate);
  const dataUrl = offscreen.toDataURL('image/png');

  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = `marina-hackathon-winter-2027-${sanitizeCertificateFilename(certificate.name)}-${certificate.id}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
