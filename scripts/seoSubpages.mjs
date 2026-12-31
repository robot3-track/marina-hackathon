import fs from 'fs';
import path from 'path';

export const SITE_ORIGIN = 'https://hackathon.marinahackclub.com';

export const INDEXABLE_LOCALES = [
  {
    code: 'en',
    hreflang: 'en',
    ogLocale: 'en_US',
    dir: 'ltr',
    title: 'Marina Winter STEM Challenge 2027 — Hack Club Marina',
    description:
      'Official site for the Marina Winter STEM Challenge 2027 by Hack Club Marina. Register on Devpost, view schedule & prizes, and verify or claim certificates.',
  },
  {
    code: 'zh-TW',
    hreflang: 'zh-Hant-TW',
    ogLocale: 'zh_TW',
    dir: 'ltr',
    title: '2027 Marina 冬季 STEM 挑戰賽 — Hack Club Marina',
    description:
      'Hack Club Marina 主辦 2027 Marina 冬季 STEM 挑戰賽官方網站（繁體中文）。2027年1月1日至3月20日線上舉行，瀏覽賽程、獎項與合作夥伴，並申請或驗證官方證書。',
  },
  {
    code: 'zh-CN',
    hreflang: 'zh-Hans-CN',
    ogLocale: 'zh_CN',
    dir: 'ltr',
    title: '2027 Marina 冬季 STEM 挑战赛 — Hack Club Marina',
    description:
      'Hack Club Marina 主办 2027 Marina 冬季 STEM 挑战赛官方网站（简体中文）。2027年1月1日至3月20日线上举行，查看赛程、奖项与合作伙伴，并申领或验证官方证书。',
  },
  {
    code: 'es',
    hreflang: 'es',
    ogLocale: 'es_ES',
    dir: 'ltr',
    title: 'Marina Winter STEM Challenge 2027 — Hack Club Marina (Español)',
    description:
      'Sitio oficial del Marina Winter STEM Challenge 2027 organizado por Hack Club Marina. Regístrate en Devpost, consulta reglas, premios y solicita o verifica tu certificado.',
  },
  {
    code: 'ja',
    hreflang: 'ja',
    ogLocale: 'ja_JP',
    dir: 'ltr',
    title: 'Marina Winter STEM Challenge 2027 — Hack Club Marina (日本語)',
    description:
      'Hack Club Marina 主催の Marina Winter STEM Challenge 2027 公式サイト。スケジュール、賞金、パートナー情報の確認や公式証明書の申請・検証が行えます。',
  },
  {
    code: 'ko',
    hreflang: 'ko',
    ogLocale: 'ko_KR',
    dir: 'ltr',
    title: 'Marina Winter STEM Challenge 2027 — Hack Club Marina (한국어)',
    description:
      'Hack Club Marina가 주최하는 2027 마리나 윈터 STEM 챌린지 공식 사이트입니다. 일정, 상금, 파트너 정보를 확인하고 공식 수료증을 신청 및 검증하세요.',
  },
  {
    code: 'vi',
    hreflang: 'vi',
    ogLocale: 'vi_VN',
    dir: 'ltr',
    title: 'Marina Winter STEM Challenge 2027 — Hack Club Marina (Tiếng Việt)',
    description:
      'Trang chính thức của Marina Winter STEM Challenge 2027 do Hack Club Marina tổ chức. Đăng ký trên Devpost, xem lịch trình, giải thưởng và nhận hoặc xác minh chứng nhận.',
  },
  {
    code: 'tl',
    hreflang: 'tl',
    ogLocale: 'tl_PH',
    dir: 'ltr',
    title: 'Marina Winter STEM Challenge 2027 — Hack Club Marina (Tagalog)',
    description:
      'Opisyal na website ng Marina Winter STEM Challenge 2027 ng Hack Club Marina. Magrehistro sa Devpost, tingnan ang iskedyul at mga premyo, at kunin o i-verify ang sertipiko.',
  },
  {
    code: 'fr',
    hreflang: 'fr',
    ogLocale: 'fr_FR',
    dir: 'ltr',
    title: 'Marina Winter STEM Challenge 2027 — Hack Club Marina (Français)',
    description:
      'Site officiel du Marina Winter STEM Challenge 2027 organisé par Hack Club Marina. Inscrivez-vous sur Devpost, consultez le règlement, les prix et vérifiez vos certificats.',
  },
  {
    code: 'de',
    hreflang: 'de',
    ogLocale: 'de_DE',
    dir: 'ltr',
    title: 'Marina Winter STEM Challenge 2027 — Hack Club Marina (Deutsch)',
    description:
      'Offizielle Website der Marina Winter STEM Challenge 2027 von Hack Club Marina. Jetzt auf Devpost anmelden, Zeitplan und Preise ansehen und Zertifikate prüfen.',
  },
  {
    code: 'pt',
    hreflang: 'pt',
    ogLocale: 'pt_BR',
    dir: 'ltr',
    title: 'Marina Winter STEM Challenge 2027 — Hack Club Marina (Português)',
    description:
      'Site oficial do Marina Winter STEM Challenge 2027 realizado pelo Hack Club Marina. Inscreva-se no Devpost, veja cronograma e prêmios e valide ou baixe seu certificado.',
  },
  {
    code: 'ar',
    hreflang: 'ar',
    ogLocale: 'ar_AR',
    dir: 'rtl',
    title: 'تحدي مارينا الشتوي للعلوم والتكنولوجيا 2027 — Hack Club Marina',
    description:
      'الموقع الرسمي لتحدي مارينا الشتوي للعلوم والتكنولوجيا 2027 من تنظيم Hack Club Marina. سجل عبر Devpost واستعرض الجوائز والجدول الزمني وتحقق من الشهادات الرسمية.',
  },
  {
    code: 'hi',
    hreflang: 'hi',
    ogLocale: 'hi_IN',
    dir: 'ltr',
    title: 'Marina Winter STEM Challenge 2027 — Hack Club Marina (हिन्दी)',
    description:
      'Hack Club Marina द्वारा आयोजित Marina Winter STEM Challenge 2027 की आधिकारिक वेबसाइट। Devpost पर पंजीकरण करें, नियम व पुरस्कार देखें और आधिकारिक प्रमाणपत्र प्राप्त करें।',
  },
  {
    code: 'ru',
    hreflang: 'ru',
    ogLocale: 'ru_RU',
    dir: 'ltr',
    title: 'Marina Winter STEM Challenge 2027 — Hack Club Marina (Русский)',
    description:
      'Официальный сайт хакатона Marina Winter STEM Challenge 2027 от Hack Club Marina. Регистрация на Devpost, расписание, призы и проверка или получение сертификатов.',
  },
  {
    code: 'uk',
    hreflang: 'uk',
    ogLocale: 'uk_UA',
    dir: 'ltr',
    title: 'Marina Winter STEM Challenge 2027 — Hack Club Marina (Українська)',
    description:
      'Офіційний сайт Marina Winter STEM Challenge 2027 від Hack Club Marina. Реєструйтесь на Devpost, переглядайте розклад та призи, отримуйте й перевіряйте сертифікати.',
  },
  {
    code: 'it',
    hreflang: 'it',
    ogLocale: 'it_IT',
    dir: 'ltr',
    title: 'Marina Winter STEM Challenge 2027 — Hack Club Marina (Italiano)',
    description:
      'Sito ufficiale di Marina Winter STEM Challenge 2027 a cura di Hack Club Marina. Registrati su Devpost, consulta premi e regolamento e verifica o richiedi i certificati.',
  },
  {
    code: 'tr',
    hreflang: 'tr',
    ogLocale: 'tr_TR',
    dir: 'ltr',
    title: 'Marina Winter STEM Challenge 2027 — Hack Club Marina (Türkçe)',
    description:
      'Hack Club Marina tarafından düzenlenen Marina Winter STEM Challenge 2027 resmi sitesi. Devpost üzerinden kayıt olun, takvimi ve ödülleri inceleyin, sertifikanızı doğrulayın.',
  },
  {
    code: 'id',
    hreflang: 'id',
    ogLocale: 'id_ID',
    dir: 'ltr',
    title: 'Marina Winter STEM Challenge 2027 — Hack Club Marina (Indonesia)',
    description:
      'Situs resmi Marina Winter STEM Challenge 2027 oleh Hack Club Marina. Daftar di Devpost, lihat jadwal dan hadiah, serta klaim atau verifikasi sertifikat resmi.',
  },
  {
    code: 'th',
    hreflang: 'th',
    ogLocale: 'th_TH',
    dir: 'ltr',
    title: 'Marina Winter STEM Challenge 2027 — Hack Club Marina (ภาษาไทย)',
    description:
      'เว็บไซต์อย่างเป็นทางการของ Marina Winter STEM Challenge 2027 โดย Hack Club Marina ลงทะเบียนผ่าน Devpost ดูตารางเวลา รางวัล และขอรับหรือตรวจสอบใบประกาศนียบัตร',
  },
  {
    code: 'pl',
    hreflang: 'pl',
    ogLocale: 'pl_PL',
    dir: 'ltr',
    title: 'Marina Winter STEM Challenge 2027 — Hack Club Marina (Polski)',
    description:
      'Oficjalna strona Marina Winter STEM Challenge 2027 organizowanego przez Hack Club Marina. Zarejestruj się na Devpost, sprawdź harmonogram, nagrody i zweryfikuj certyfikat.',
  },
];

export const INDEXABLE_SUBROUTES = ['', 'schedule', 'prizes', 'claim', 'verify', 'instagram'];

function escapeHtmlAttr(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function buildHreflangLinksHtml(subRoute) {
  const suffix = subRoute ? `/${subRoute}` : '';
  const defaultHref = `${SITE_ORIGIN}${suffix || '/'}`;
  const lines = [
    `<link rel="alternate" hreflang="x-default" href="${escapeHtmlAttr(defaultHref)}" />`,
  ];
  for (const loc of INDEXABLE_LOCALES) {
    lines.push(
      `<link rel="alternate" hreflang="${escapeHtmlAttr(loc.hreflang)}" href="${escapeHtmlAttr(
        `${SITE_ORIGIN}/${loc.code}${suffix}`
      )}" />`
    );
  }
  return lines.join('\n    ');
}

export function buildSitemapXml() {
  const lastmod = new Date().toISOString().split('T')[0];
  const urlEntries = [];

  for (const sub of INDEXABLE_SUBROUTES) {
    const suffix = sub ? `/${sub}` : '';
    const alternates = [
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE_ORIGIN}${suffix || '/'}" />`,
      ...INDEXABLE_LOCALES.map(
        (loc) =>
          `    <xhtml:link rel="alternate" hreflang="${loc.hreflang}" href="${SITE_ORIGIN}/${loc.code}${suffix}" />`
      ),
    ].join('\n');

    urlEntries.push(
      `  <url>\n    <loc>${SITE_ORIGIN}${suffix || '/'}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <priority>${sub === '' ? '1.0' : '0.8'}</priority>\n${alternates}\n  </url>`
    );

    for (const loc of INDEXABLE_LOCALES) {
      urlEntries.push(
        `  <url>\n    <loc>${SITE_ORIGIN}/${loc.code}${suffix}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <priority>${sub === '' ? '0.9' : '0.7'}</priority>\n${alternates}\n  </url>`
      );
    }
  }

  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n` +
    `        xmlns:xhtml="http://www.w3.org/1999/xhtml">\n` +
    `${urlEntries.join('\n')}\n` +
    `</urlset>\n`
  );
}

export function generateLocalizedSubpages(distDir, baseHtml) {
  for (const loc of INDEXABLE_LOCALES) {
    for (const sub of INDEXABLE_SUBROUTES) {
      const suffix = sub ? `/${sub}` : '';
      const canonicalUrl = `${SITE_ORIGIN}/${loc.code}${suffix}`;
      const hreflangs = buildHreflangLinksHtml(sub);
      const escTitle = escapeHtmlAttr(loc.title);
      const escDesc = escapeHtmlAttr(loc.description);

      let html = baseHtml;
      html = html.replace(
        /<html\b[^>]*>/i,
        `<html lang="${escapeHtmlAttr(loc.code)}" dir="${loc.dir}">`
      );
      html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escTitle}</title>`);
      html = html.replace(
        /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
        `<meta name="description" content="${escDesc}" />`
      );
      html = html.replace(
        /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
        `<meta property="og:title" content="${escTitle}" />`
      );
      html = html.replace(
        /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
        `<meta property="og:description" content="${escDesc}" />`
      );

      // Remove base canonical/og:url/hreflang if present to inject route-specific tags
      html = html.replace(/<link\s+rel="canonical"[^>]*\/?>\s*/gi, '');
      html = html.replace(/<meta\s+property="og:url"[^>]*\/?>\s*/gi, '');
      html = html.replace(/<meta\s+property="og:locale"[^>]*\/?>\s*/gi, '');
      html = html.replace(/<link\s+rel="alternate"\s+hreflang="[^"]*"[^>]*\/?>\s*/gi, '');

      const injectedTags =
        `    <link rel="canonical" href="${escapeHtmlAttr(canonicalUrl)}" />\n` +
        `    <meta property="og:url" content="${escapeHtmlAttr(canonicalUrl)}" />\n` +
        `    <meta property="og:locale" content="${escapeHtmlAttr(loc.ogLocale)}" />\n` +
        `    ${hreflangs}\n` +
        `    <script>window.__INITIAL_URL_LANG__=${JSON.stringify(loc.code)};</script>\n` +
        `  </head>`;

      html = html.replace(/<\/head>/i, injectedTags);

      const targetDir = sub
        ? path.join(distDir, loc.code, sub)
        : path.join(distDir, loc.code);
      fs.mkdirSync(targetDir, { recursive: true });
      fs.writeFileSync(path.join(targetDir, 'index.html'), html, 'utf8');

      // Also emit clean-URL .html file (/zh-TW.html, /zh-TW/schedule.html)
      const cleanHtmlPath = sub
        ? path.join(distDir, loc.code, `${sub}.html`)
        : path.join(distDir, `${loc.code}.html`);
      fs.mkdirSync(path.dirname(cleanHtmlPath), { recursive: true });
      fs.writeFileSync(cleanHtmlPath, html, 'utf8');
    }
  }

  fs.writeFileSync(path.join(distDir, 'sitemap.xml'), buildSitemapXml(), 'utf8');
}
