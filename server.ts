import 'dotenv/config';
import express from 'express';
import path from 'path';
import { createApiRouter } from './api/_router.js';

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.set('trust proxy', 1);
app.use(express.json({ limit: '2mb' }));
app.use('/api', createApiRouter());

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
    app.use(express.static(path.join(process.cwd(), 'dist')));
    app.get('*', (req, res) => {
      const normalized = (req.path.replace(/\/+/g, '/').replace(/\/+$/, '') || '/').toLowerCase();
      if (!KNOWN_ROUTES.has(normalized)) {
        res.status(404).sendFile(path.join(process.cwd(), 'dist', 'index.html'));
        return;
      }
      res.sendFile(path.join(process.cwd(), 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
