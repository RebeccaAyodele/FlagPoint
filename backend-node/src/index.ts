import express, { Request, Response } from 'express';
import cors from 'cors';
import { config } from './config.js';
import { EncounterClient } from './services/EncounterClient.js';
import { ClusterService } from './services/ClusterService.js';
import { createClustersRouter } from './routes/clusters.js';
import { requestLogger } from './middleware/requestLogger.js';
import { errorHandler } from './middleware/errorHandler.js';

const encounterClient = new EncounterClient(config.fastapiInternalUrl, config.internalToken);
const clusterService = new ClusterService(encounterClient);

const app = express();

app.use(cors());
app.use(express.json());
app.use(requestLogger);

app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'ok',
    service: 'flagpoint-node',
    timestamp: new Date().toISOString(),
  });
});

app.get('/', (_req: Request, res: Response) => {
  res.status(200).json({
    service: 'flagpoint-node',
    description: 'FlagPoint clustering engine',
    version: '1.0.0',
    endpoints: ['GET /health', 'GET /api/clusters', 'GET /api/clusters/history', 'GET /api/clusters/:id'],
  });
});

app.use('/api', createClustersRouter(clusterService));

// 404 — must be registered after all routes
app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Error handler must be last
app.use(errorHandler);

const server = app.listen(config.port, () => {
  console.log(`[flagpoint-node] Running on port ${config.port}`);
  console.log(`[flagpoint-node] FastAPI: ${config.fastapiInternalUrl}`);
  console.log(`[flagpoint-node] Environment: ${config.nodeEnv}`);
});

function shutdown(signal: string): void {
  console.log(`[flagpoint-node] ${signal} received — shutting down`);
  server.close(() => {
    console.log('[flagpoint-node] Closed. Exiting.');
    process.exit(0);
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
