import express from 'express';
import { createApiRouter } from './_router.js';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

const jsonParser = express.json({ limit: '512kb' });
app.use((req, res, next) => {
  if (req.body !== undefined && req.body !== null) {
    next();
    return;
  }
  jsonParser(req, res, next);
});

const apiRouter = createApiRouter();
app.use('/api', apiRouter);
app.use('/', apiRouter);

app.use((_err, _req, res, _next) => {
  res.status(500).json({ error: 'Internal server error.' });
});

export default app;
