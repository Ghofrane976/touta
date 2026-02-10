import express from 'express';
import { verifyToken } from '../middleware/auth.js';
import { getBeneficiairesForAdmin, updateAdminStatus } from '../controllers/beneficiaireController.js';

const router = express.Router();

// GET tous les bénéficiaires (admin)
router.get('/', verifyToken, getBeneficiairesForAdmin);

// PUT pour mettre à jour le statut admin d’un bénéficiaire
router.put('/status/:id', verifyToken, updateAdminStatus);

export default router;
