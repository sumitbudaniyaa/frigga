import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import { isDatabaseConnected } from './config/db.js';
import { env } from './config/env.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { applicationRouter } from './routes/application.routes.js';
import { authRouter } from './routes/auth.routes.js';
import { logger } from './utils/logger.js';

export function createApp(): Express {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.CLIENT_ORIGIN,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '100kb' }));
  app.use(
    pinoHttp({
      logger,
      autoLogging: env.NODE_ENV !== 'test',
    }),
  );

  app.get('/api/health', (_req, res) => {
    const dbConnected = isDatabaseConnected();
    if (!dbConnected) {
      res.status(503).json({ status: 'error', db: false });
      return;
    }
    res.status(200).json({ status: 'ok', db: true });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/applications', applicationRouter);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
