import express from 'express';
import { createApiRouter } from '../server/apiApp';

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '2mb' }));

const apiRouter = createApiRouter();
app.use('/api', apiRouter);
app.use('/', apiRouter);

export default app;
