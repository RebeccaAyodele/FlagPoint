import { Router, Request, Response, NextFunction } from 'express';
import { ClusterService } from '../services/ClusterService.js';

// /clusters/history must be registered before /clusters/:id so Express
// doesn't match the literal string "history" as the :id param.
export function createClustersRouter(clusterService: ClusterService): Router {
  const router = Router();

  router.get('/clusters', async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const clusters = await clusterService.getActiveClusters();
      return res.status(200).json({ clusters });
    } catch (err: unknown) {
      return handleServiceError(err, res, next, 'Could not load cluster data, retrying...');
    }
  });

  router.get('/clusters/history', async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const series = await clusterService.getClusterHistory();
      return res.status(200).json({ series });
    } catch (err: unknown) {
      return handleServiceError(err, res, next, 'Could not load cluster history');
    }
  });

  router.get('/clusters/:id', async (req: Request, res: Response, next: NextFunction) => {
    const { id } = req.params;

    if (!id || id.trim() === '') {
      return res.status(400).json({ error: 'Cluster ID is required' });
    }

    try {
      const detail = await clusterService.getClusterDetail(id);
      return res.status(200).json(detail);
    } catch (err: unknown) {
      if (err instanceof Error && err.message.startsWith('NOT_FOUND:')) {
        return res.status(404).json({ error: `Cluster '${id}' not found` });
      }
      return handleServiceError(err, res, next, 'Could not load cluster details');
    }
  });

  return router;
}

function handleServiceError(
  err: unknown,
  res: Response,
  next: NextFunction,
  fallbackMessage: string
): void {
  if (err instanceof Error) {
    const isUpstreamError =
      err.message.includes('Could not reach the FastAPI backend') ||
      err.message.includes('FastAPI') ||
      err.message.includes('ECONNREFUSED') ||
      err.message.includes('fetch failed');

    if (isUpstreamError) {
      res.status(503).json({ error: fallbackMessage });
      return;
    }

    next(err);
    return;
  }

  next(new Error(fallbackMessage));
}
