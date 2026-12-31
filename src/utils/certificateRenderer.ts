import { jsPDF } from 'jspdf';
import {
  CertificateTier,
  HackathonPartner,
  PublicCertificate,
} from '../types';
import { loadPublicPartners } from '../services/certificateStore';
import { DEFAULT_PARTNERS } from '../hooks/useLiveHackathon';

export const CERT_WIDTH = 2200;
export const CERT_HEIGHT = 1700;

const COGNITA_LOGO_PATH = '/assets/aistudio/9e9c4097b_logo__1__e1056cda.png';

const imageCache = new Map<string, Promise<HTMLImageElement | null>>();

function resolvePartnerLogoSrc(partner: HackathonPartner): string {
  const isCognita =
    partner.id.toLowerCase().includes('cognita') ||
    partner.name.toLowerCase().includes('cognita');
  if (isCognita) return COGNITA_LOGO_PATH;

  const clean = (partner.logoUrl || '').trim();
  if (clean === '/cognita-solutions-logo.svg') return COGNITA_LOGO_PATH;
  return clean;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  const cleanSrc = src.trim();
  if (!cleanSrc) return Promise.resolve(null);

  const existing = imageCache.get(cleanSrc);
  if (existing) return existing;

  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if ((img.naturalWidth || img.width) > 0 && (img.naturalHeight || img.height) > 0) {
        resolve(img);
      } else {
        imageCache.delete(cleanSrc);
        resolve(null);
      }
    };
    img.onerror = () => {
      imageCache.delete(cleanSrc);
      resolve(null);
    };
    img.src = cleanSrc;
  });

  imageCache.set(cleanSrc, promise);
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
  const iw = img.naturalWidth || img.width || maxW;
  const ih = img.naturalHeight || img.height || maxH;
  const scale = Math.min(maxW / iw, maxH / ih);
  const w = iw * scale;
  const h = ih * scale;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, cx - w / 2, cy - h / 2, w, h);
  ctx.restore();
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

function drawTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  tracking: number,
  align: 'left' | 'center' | 'right' = 'center'
): number {
  const chars = Array.from(text);
  if (chars.length === 0) return 0;

  let totalWidth = 0;
  for (let i = 0; i < chars.length; i++) {
    totalWidth += ctx.measureText(chars[i]).width;
    if (i < chars.length - 1) totalWidth += tracking;
  }

  let cursorX = x;
  if (align === 'center') cursorX = x - totalWidth / 2;
  else if (align === 'right') cursorX = x - totalWidth;

  ctx.save();
  ctx.textAlign = 'left';
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    ctx.fillText(ch, cursorX, y);
    cursorX += ctx.measureText(ch).width + tracking;
  }
  ctx.restore();

  return totalWidth;
}

interface TierTheme {
  title: string;
  waveColor: string;
  titleColor: string;
  crestStroke: string;
}

const TIER_THEMES: Record<CertificateTier, TierTheme> = {
  first_place: {
    title: 'FIRST OVERALL PLACE AWARD',
    waveColor: 'rgba(184, 142, 34, 0.42)',
    titleColor: '#0f172a',
    crestStroke: '#b88e22',
  },
  top10: {
    title: 'TOP 10 RECOGNITION AWARD',
    waveColor: 'rgba(188, 152, 54, 0.36)',
    titleColor: '#0f172a',
    crestStroke: '#2c4eb3',
  },
  participant: {
    title: 'CERTIFICATE OF COMPLETION',
    waveColor: 'rgba(196, 160, 62, 0.36)',
    titleColor: '#0f172a',
    crestStroke: '#ec3750',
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

async function resolveActivePartners(
  providedPartners?: HackathonPartner[]
): Promise<HackathonPartner[]> {
  if (providedPartners && providedPartners.length > 0) {
    return providedPartners;
  }
  try {
    const livePartners = await loadPublicPartners();
    if (livePartners.length > 0) return livePartners;
  } catch {
    // Fallback cleanly to defaults if offline
  }
  return DEFAULT_PARTNERS;
}

function selectFooterSponsors(allPartners: HackathonPartner[]): HackathonPartner[] {
  const nonHost = allPartners.filter(
    (p) =>
      p.id !== 'partner-hackclub-marina' &&
      p.name.trim().toLowerCase() !== 'hack club marina'
  );
  return nonHost.length > 0 ? nonHost : allPartners;
}

/**
 * Draws the symmetrical, flowing golden guilloché ribbon border inspired by
 * traditional honor society certificates.
 */
function drawGuillocheRibbonBorder(ctx: CanvasRenderingContext2D, strokeColor: string) {
  const lines = 16;
  ctx.save();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 1.25;

  for (const side of [-1, 1] as const) {
    const mapX = (leftX: number) => (side === -1 ? leftX : CERT_WIDTH - leftX);

    for (let i = 0; i < lines; i++) {
      const u = i / (lines - 1);

      const p0x = mapX(635 - u * 170);
      const p0y = 78 + u * 16;

      const c0ax = mapX(275 - u * 110);
      const c0ay = 82 + u * 18;
      const c0bx = mapX(108 + u * 118);
      const c0by = 175 + u * 12;

      const ax = mapX(108 + u * 118);
      const ay = 345;

      const c1ax = mapX(108 + u * 118);
      const c1ay = 490;
      const c1bx = mapX(355 + u * 66);
      const c1by = 525;

      const bx = mapX(355 + u * 66);
      const by = 670;

      const c2ax = mapX(355 + u * 66);
      const c2ay = 815;
      const c2bx = mapX(104 + u * 114);
      const c2by = 860;

      const cx = mapX(104 + u * 114);
      const cy = 1015;

      const c3ax = mapX(104 + u * 114);
      const c3ay = 1230 - u * 30;
      const c3bx = mapX(650);
      const c3by = 1355 - u * 85;

      const dx = CERT_WIDTH / 2;
      const dy = 1305 - u * 115;

      ctx.beginPath();
      ctx.moveTo(p0x, p0y);
      ctx.bezierCurveTo(c0ax, c0ay, c0bx, c0by, ax, ay);
      ctx.bezierCurveTo(c1ax, c1ay, c1bx, c1by, bx, by);
      ctx.bezierCurveTo(c2ax, c2ay, c2bx, c2by, cx, cy);
      ctx.bezierCurveTo(c3ax, c3ay, c3bx, c3by, dx, dy);
      ctx.stroke();
    }
  }

  ctx.restore();
}

function drawHackClubCrest(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  hcMarinaLogo: HTMLImageElement | null,
  accentColor: string
) {
  ctx.save();
  const w = 176;
  const h = 204;
  const topY = cy - h / 2;

  ctx.beginPath();
  ctx.moveTo(cx - w / 2, topY + 14);
  ctx.quadraticCurveTo(cx, topY - 10, cx + w / 2, topY + 14);
  ctx.lineTo(cx + w / 2, topY + h * 0.56);
  ctx.quadraticCurveTo(cx + w / 2, topY + h * 0.86, cx, topY + h);
  ctx.quadraticCurveTo(cx - w / 2, topY + h * 0.86, cx - w / 2, topY + h * 0.56);
  ctx.closePath();

  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = '#141926';
  ctx.stroke();

  ctx.beginPath();
  const iw = w - 18;
  const ih = h - 18;
  const iTopY = cy - ih / 2;
  ctx.moveTo(cx - iw / 2, iTopY + 12);
  ctx.quadraticCurveTo(cx, iTopY - 8, cx + iw / 2, iTopY + 12);
  ctx.lineTo(cx + iw / 2, iTopY + ih * 0.55);
  ctx.quadraticCurveTo(cx + iw / 2, iTopY + ih * 0.84, cx, iTopY + ih);
  ctx.quadraticCurveTo(cx - iw / 2, iTopY + ih * 0.84, cx - iw / 2, iTopY + ih * 0.55);
  ctx.closePath();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = accentColor;
  ctx.stroke();
  ctx.restore();

  if (hcMarinaLogo) {
    drawImageContain(ctx, hcMarinaLogo, cx, cy - 4, 114, 114, 1);
  }
}

function drawSponsorStrip(
  ctx: CanvasRenderingContext2D,
  hcMarinaLogo: HTMLImageElement | null,
  sponsors: HackathonPartner[],
  sponsorLogos: Array<HTMLImageElement | null>,
  displaySans: string
) {
  const stripTopY = 1434;
  const stripCenterY = 1568;

  // Full-width crisp divider above official partnership band
  ctx.save();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(68, stripTopY);
  ctx.lineTo(CERT_WIDTH - 68, stripTopY);
  ctx.stroke();
  ctx.restore();

  // Left host attribution anchor ("Hack Club Marina" + "IN PARTNERSHIP WITH" + vertical rule)
  const anchorCenterX = 258;
  if (hcMarinaLogo) {
    drawImageContain(ctx, hcMarinaLogo, anchorCenterX, stripTopY + 94, 114, 78, 1);
  } else {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ec3750';
    ctx.font = `800 22px ${displaySans}`;
    ctx.fillText('HACK CLUB MARINA', anchorCenterX, stripTopY + 94);
  }

  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#0f172a';
  ctx.font = `800 15px ${displaySans}`;
  drawTrackedText(ctx, 'IN PARTNERSHIP WITH', anchorCenterX, stripTopY + 172, 2.2, 'center');

  // Clean vertical separator bar matching reference layout
  const dividerX = 448;
  ctx.save();
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(dividerX, stripTopY + 42);
  ctx.lineTo(dividerX, CERT_HEIGHT - 44);
  ctx.stroke();
  ctx.restore();

  if (sponsors.length === 0) return;

  const zoneLeft = dividerX + 42;
  const zoneRight = CERT_WIDTH - 76;
  const zoneWidth = zoneRight - zoneLeft;

  const useTwoRows = sponsors.length > 6;
  const rowCount = useTwoRows ? 2 : 1;
  const perRow = Math.ceil(sponsors.length / rowCount);

  for (let rowIdx = 0; rowIdx < rowCount; rowIdx++) {
    const start = rowIdx * perRow;
    const end = Math.min(sponsors.length, start + perRow);
    const rowItems = sponsors.slice(start, end);
    if (rowItems.length === 0) continue;

    const slotW = Math.min(340, zoneWidth / rowItems.length);
    const totalRowW = slotW * rowItems.length;
    const rowStartX = zoneLeft + (zoneWidth - totalRowW) / 2;
    const rowCenterY = useTwoRows
      ? rowIdx === 0
        ? stripTopY + 74
        : stripTopY + 194
      : stripCenterY;
    const logoMaxH = useTwoRows ? 50 : 76;
    const logoMaxW = Math.min(useTwoRows ? 96 : 128, slotW * 0.56);

    rowItems.forEach((partner, idx) => {
      const globalIdx = start + idx;
      const img = sponsorLogos[globalIdx];
      const cx = rowStartX + slotW * (idx + 0.5);
      const logoCy = useTwoRows ? rowCenterY - 12 : rowCenterY - 18;
      const nameY = useTwoRows ? rowCenterY + 34 : rowCenterY + 44;

      if (img) {
        drawImageContain(ctx, img, cx, logoCy, logoMaxW, logoMaxH, 0.98);
      } else {
        const boxW = Math.min(slotW - 28, useTwoRows ? 82 : 98);
        const boxH = useTwoRows ? 42 : 56;
        ctx.save();
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(cx - boxW / 2, logoCy - boxH / 2, boxW, boxH);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#0f172a';
        const initials = partner.name
          .trim()
          .split(/\s+/)
          .slice(0, 2)
          .map((w) => w[0]?.toUpperCase() || '')
          .join('');
        ctx.font = `800 ${useTwoRows ? 18 : 22}px ${displaySans}`;
        ctx.fillText(initials || 'SP', cx, logoCy + 1);
        ctx.restore();
      }

      const labelText = partner.name.trim();
      const labelSize = fitTextFontSize(
        ctx,
        labelText,
        slotW - 24,
        useTwoRows ? 16 : 19,
        12,
        (sz) => `700 ${sz}px ${displaySans}`
      );
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#0f172a';
      ctx.font = `700 ${labelSize}px ${displaySans}`;
      ctx.fillText(labelText, cx, nameY);
    });
  }
}

export async function renderCertificateToCanvas(
  canvas: HTMLCanvasElement,
  certificate: PublicCertificate,
  partners?: HackathonPartner[]
): Promise<void> {
  if (typeof document !== 'undefined' && document.fonts) {
    try {
      await Promise.all([
        document.fonts.load('700 66px "Cormorant Garamond"'),
        document.fonts.load('500 38px "Cormorant Garamond"'),
        document.fonts.load('700 112px "Cormorant Garamond"'),
        document.fonts.load('400 72px "Great Vibes"'),
        document.fonts.load('700 24px "Google Sans Flex"'),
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

  const activePartners = await resolveActivePartners(partners);
  const footerSponsors = selectFooterSponsors(activePartners);

  const [hcMarinaLogo, marinaLogo, ...sponsorLogos] = await Promise.all([
    loadImage('/hackclub-marina-logo.png'),
    loadImage('/marina-hs-logo-transparent.png'),
    ...footerSponsors.map((p) => loadImage(resolvePartnerLogoSrc(p))),
  ]);

  const theme = TIER_THEMES[certificate.tier] ?? TIER_THEMES.participant;

  const displaySans = '"Google Sans Flex", "Plus Jakarta Sans", system-ui, sans-serif';
  const formalSerif = '"Cormorant Garamond", Georgia, "Times New Roman", serif';
  const signatureFont = '"Great Vibes", "Snell Roundhand", "Brush Script MT", cursive';

  const inkDark = '#0f172a';
  const inkBody = '#1e293b';
  const inkMuted = '#475569';
  const centerX = CERT_WIDTH / 2;

  // 1. Clean Archival White Paper Surface
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, CERT_WIDTH, CERT_HEIGHT);

  // 2. Flowing Golden Guilloché Border (matching the honor society example)
  drawGuillocheRibbonBorder(ctx, theme.waveColor);

  // 3. Minimal Formal Title & Lead-in
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillStyle = theme.titleColor;

  const titleSize = fitTextFontSize(
    ctx,
    theme.title,
    1120,
    64,
    40,
    (sz) => `700 ${sz}px ${formalSerif}`
  );
  ctx.font = `700 ${titleSize}px ${formalSerif}`;
  drawTrackedText(ctx, theme.title, centerX, 204, 2.4, 'center');

  ctx.fillStyle = inkBody;
  ctx.font = `500 38px ${formalSerif}`;
  ctx.fillText('Awarded to', centerX, 290);

  // 4. Recipient Full Name (generous whitespace above & below)
  const displayName = certificate.name.trim() || 'Participant Name';
  const nameSize = fitTextFontSize(
    ctx,
    displayName,
    1440,
    114,
    56,
    (sz) => `700 ${sz}px ${formalSerif}`
  );
  ctx.fillStyle = inkDark;
  ctx.font = `700 ${nameSize}px ${formalSerif}`;
  ctx.fillText(displayName, centerX, 424);

  // 5. Concise Recognition Statement & Event Name
  ctx.fillStyle = inkBody;
  ctx.font = `500 36px ${formalSerif}`;
  ctx.fillText('in recognition of STEM project completion in the', centerX, 554);

  ctx.fillStyle = inkDark;
  ctx.font = `700 58px ${formalSerif}`;
  ctx.fillText('Marina Winter STEM Challenge 2027', centerX, 636);

  const projectLine = certificate.projectTitle?.trim()
    ? `${certificate.projectTitle.trim()}  ·  Hack Club Marina High School`
    : 'Hack Club Marina High School';

  ctx.fillStyle = inkBody;
  ctx.font = `500 34px ${formalSerif}`;
  ctx.fillText('at', centerX, 708);

  const projSize = fitTextFontSize(
    ctx,
    projectLine,
    1260,
    36,
    24,
    (sz) => `600 ${sz}px ${formalSerif}`
  );
  ctx.fillStyle = inkDark;
  ctx.font = `600 ${projSize}px ${formalSerif}`;
  ctx.fillText(projectLine, centerX, 766);

  const issuedDateText = certificate.issuedDate?.trim() || 'March 28, 2027';
  ctx.fillStyle = inkBody;
  ctx.font = `500 34px ${formalSerif}`;
  ctx.fillText(`on ${issuedDateText}`, centerX, 838);

  // 6. Symmetrically Aligned Signature & Institution Columns + Center Crest
  const leftSigStart = 290;
  const leftSigEnd = 740;
  const leftSigCenter = (leftSigStart + leftSigEnd) / 2;

  const rightSigStart = CERT_WIDTH - 740;
  const rightSigEnd = CERT_WIDTH - 290;
  const rightSigCenter = (rightSigStart + rightSigEnd) / 2;

  const topRuleY = 1006;
  const bottomRuleY = 1152;

  ctx.save();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  // Left column top & bottom rules
  ctx.moveTo(leftSigStart, topRuleY);
  ctx.lineTo(leftSigEnd, topRuleY);
  ctx.moveTo(leftSigStart, bottomRuleY);
  ctx.lineTo(leftSigEnd, bottomRuleY);
  // Right column top & bottom rules
  ctx.moveTo(rightSigStart, topRuleY);
  ctx.lineTo(rightSigEnd, topRuleY);
  ctx.moveTo(rightSigStart, bottomRuleY);
  ctx.lineTo(rightSigEnd, bottomRuleY);
  ctx.stroke();
  ctx.restore();

  // Left column — cleanly centered so script descenders stay comfortably above bottomRuleY
  ctx.textAlign = 'center';
  ctx.fillStyle = inkMuted;
  ctx.font = `italic 500 21px ${formalSerif}`;
  ctx.fillText('Chapter President', leftSigCenter, topRuleY + 26);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#0f172a';
  ctx.font = `400 66px ${signatureFont}`;
  ctx.fillText('Yohan Chang', leftSigCenter, bottomRuleY - 26);
  ctx.restore();

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillStyle = inkDark;
  ctx.font = `600 24px ${formalSerif}`;
  ctx.fillText('Yohan Chang', leftSigCenter, bottomRuleY + 28);
  ctx.fillStyle = inkMuted;
  ctx.font = `italic 500 21px ${formalSerif}`;
  ctx.fillText('Hack Club Marina · Lead Judge', leftSigCenter, bottomRuleY + 58);

  // Center Hack Club Marina Shield Crest (single crisp centered mark)
  drawHackClubCrest(ctx, centerX, 1114, hcMarinaLogo, theme.crestStroke);

  // Right column — cleanly centered & vertically matched to signature baseline
  ctx.textAlign = 'center';
  ctx.fillStyle = inkMuted;
  ctx.font = `italic 500 21px ${formalSerif}`;
  ctx.fillText('Host Institution', rightSigCenter, topRuleY + 26);

  const schoolLabel = 'Marina High School';
  ctx.font = `600 30px ${formalSerif}`;
  if (marinaLogo) {
    const labelW = ctx.measureText(schoolLabel).width;
    const iconSize = 36;
    const gap = 12;
    const lockupW = iconSize + gap + labelW;
    const lockupLeft = rightSigCenter - lockupW / 2;
    const schoolY = bottomRuleY - 44;
    drawImageContain(ctx, marinaLogo, lockupLeft + iconSize / 2, schoolY, iconSize, iconSize, 0.95);
    ctx.textAlign = 'left';
    ctx.fillStyle = inkDark;
    ctx.fillText(schoolLabel, lockupLeft + iconSize + gap, schoolY + 2);
  } else {
    ctx.textAlign = 'center';
    ctx.fillStyle = inkDark;
    ctx.fillText(schoolLabel, rightSigCenter, bottomRuleY - 42);
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = inkDark;
  ctx.font = `600 24px ${formalSerif}`;
  ctx.fillText('Huntington Beach, CA', rightSigCenter, bottomRuleY + 28);
  ctx.fillStyle = inkMuted;
  ctx.font = `italic 500 21px ${formalSerif}`;
  ctx.fillText('Verified STEM Credential', rightSigCenter, bottomRuleY + 58);

  // Discreet Verification ID placed cleanly below the golden ribbon curve so it never overlaps strokes
  ctx.textAlign = 'center';
  ctx.fillStyle = inkMuted;
  ctx.font = `italic 500 19px ${formalSerif}`;
  ctx.fillText(
    `Certificate ID: ${certificate.id}  ·  Verify at hackathon.marinahackclub.com`,
    centerX,
    1382
  );

  // 7. Live-Updating Sponsors & Partners Footer Band
  drawSponsorStrip(ctx, hcMarinaLogo, footerSponsors, sponsorLogos, displaySans);
}

export async function exportCertificatePdf(
  certificate: PublicCertificate,
  partners?: HackathonPartner[]
): Promise<void> {
  const offscreen = document.createElement('canvas');
  await renderCertificateToCanvas(offscreen, certificate, partners);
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

export async function exportCertificatePng(
  certificate: PublicCertificate,
  partners?: HackathonPartner[]
): Promise<void> {
  const offscreen = document.createElement('canvas');
  await renderCertificateToCanvas(offscreen, certificate, partners);
  const dataUrl = offscreen.toDataURL('image/png');

  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = `marina-hackathon-winter-2027-${sanitizeCertificateFilename(certificate.name)}-${certificate.id}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
