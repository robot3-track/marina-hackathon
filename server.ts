import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { createApiRouter } from './api/_router.js';
import { matchUrlLanguageCode } from './src/data/languages.js';
import { buildSitemapXml } from './scripts/seoSubpages.mjs';

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.set('trust proxy', 1);
app.use(express.json({ limit: '2mb' }));
app.use('/api', createApiRouter());

app.get('/sitemap.xml', (_req, res) => {
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.send(buildSitemapXml());
});

async function startServer() {
  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const KNOWN_ROUTES = new Set([
      '/',
      '/index.html',
      '/overview',
      '/about',
      '/schedule',
      '/rules',
      '/prizes',
      '/partners',
      '/claim',
      '/verify',
      '/instagram',
      '/dev-portal',
      '/president',
    ]);
    const distDir = path.join(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      const segments = req.path.split('/').filter(Boolean);
      const langCode = segments.length > 0 ? matchUrlLanguageCode(segments[0]) : null;
      const subSegments = langCode ? segments.slice(1) : segments;
      const subNormalized =
        ('/' + subSegments.join('/')).replace(/\/+/g, '/').replace(/\/+$/, '').toLowerCase() ||
        '/';

      if (!KNOWN_ROUTES.has(subNormalized)) {
        res.status(404).sendFile(path.join(distDir, 'index.html'));
        return;
      }

      if (langCode) {
        const cleanHtmlPath =
          subSegments.length > 0
            ? path.join(distDir, langCode, `${subSegments.join('/')}.html`)
            : path.join(distDir, `${langCode}.html`);
        if (fs.existsSync(cleanHtmlPath)) {
          res.sendFile(cleanHtmlPath);
          return;
        }
        const prerenderedPath = path.join(distDir, langCode, ...subSegments, 'index.html');
        if (fs.existsSync(prerenderedPath)) {
          res.sendFile(prerenderedPath);
          return;
        }
      }

      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
