import { Router, Request, Response } from 'express';
import { fetchInternalEncounters, fetchClinics } from '../fastapiClient.js';
import { computeClusters, computeClusterHistory } from '../clustering.js';

const router = Router();

// GET /api/clusters
router.get('/clusters', async (req: Request, res: Response) => {
  try {
    const encounters = await fetchInternalEncounters();
    const clusters = computeClusters(encounters);
    res.json({ clusters });
  } catch (error: any) {
    res.status(503).json({ error: error.message || "couldn't load cluster data, retrying..." });
  }
});

// GET /api/clusters/history
router.get('/clusters/history', async (req: Request, res: Response) => {
  try {
    const encounters = await fetchInternalEncounters();
    const series = computeClusterHistory(encounters);
    res.json({ series });
  } catch (error: any) {
    res.status(503).json({ error: error.message || "couldn't load cluster history" });
  }
});

// GET /api/clusters/:id
router.get('/clusters/:id', async (req: Request, res: Response) => {
  try {
    const clusterId = req.params.id;
    const encounters = await fetchInternalEncounters();
    const clinicMap = await fetchClinics();

    // Filter encounters matching this cluster concept ID
    const matchingEncounters = encounters.filter(e => e.normalized_concept_id === clusterId);

    if (matchingEncounters.length === 0) {
      return res.status(404).json({ error: `Cluster '${clusterId}' not found` });
    }

    const conceptName = matchingEncounters[0].normalized_concept_name || 'Unknown Symptom Concept';

    const detailedItems = matchingEncounters.map(e => {
      const clinicObj = clinicMap[e.clinic_id];
      const clinicName = clinicObj ? clinicObj.name : `Clinic ${e.clinic_id}`;
      // Use raw_symptom_text if available, fallback gracefully
      const rawText = (e as any).raw_symptom_text || conceptName;

      return {
        clinic_name: clinicName,
        raw_symptom_text: rawText,
        normalized_concept_name: conceptName,
        timestamp: e.timestamp
      };
    });

    res.json({
      cluster_id: clusterId,
      symptom_concept_name: conceptName,
      encounters: detailedItems
    });
  } catch (error: any) {
    res.status(503).json({ error: error.message || "couldn't load cluster details" });
  }
});

export default router;
