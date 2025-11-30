import express from 'express';
const router = express.Router();
import exportController from '../controllers/exportController.js';

router.post('/literatures', exportController.exportLiteratures);

export default router;