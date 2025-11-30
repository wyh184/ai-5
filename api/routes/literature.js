import express from 'express';
const router = express.Router();
import literatureController from '../controllers/literatureController.js';

router.get('/search', literatureController.searchLiteratures);
router.get('/:id', literatureController.getLiteratureDetail);
router.get('/analysis/results', literatureController.getLiteratureAnalysis);
router.get('/trends/data', literatureController.getLiteratureTrends);

export default router;