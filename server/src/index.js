import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import projectsRouter from './routes/projects.js';
import jobsRouter from './routes/jobs.js';
import reportsRouter from './routes/reports.js';
import configsRouter from './routes/configs.js';

dotenv.config({ path: 'server/.env' });

const app = express();
const port = Number(process.env.SERVER_PORT || 3001);

const allowedOrigins = (process.env.ALLOWED_ORIGINS || 'http://localhost:8080')
  .split(',')
  .map((item) => item.trim())
  .filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
      return;
    }
    callback(new Error('Not allowed by CORS'));
  },
}));
app.use(express.json({ limit: '4mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, now: new Date().toISOString() });
});

app.use('/api/projects', projectsRouter);
app.use('/api/jobs', jobsRouter);
app.use('/api/projects', reportsRouter);
app.use('/api/configs', configsRouter);

app.use((error, _req, res, _next) => {
  console.error('[api error]', error);
  res.status(500).json({
    error: error.message || '服务异常',
  });
});

app.listen(port, () => {
  console.log(`[api] listening on http://localhost:${port}`);
});
