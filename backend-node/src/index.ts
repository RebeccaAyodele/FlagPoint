import express from 'express';
import cors from 'cors';
import { PORT } from './config.js';
import clustersRouter from './routes/clusters.js';

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api', clustersRouter);

app.get('/', (req, res) => {
  res.json({
    service: 'backend-node',
    status: 'running',
    description: 'FlagPoint clustering engine'
  });
});

app.listen(PORT, () => {
  console.log(`[backend-node] Clustering service listening on port ${PORT}`);
});
