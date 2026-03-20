import express from 'express';
import {
  getUserStats,
  getCurrentUser
} from '../controller/user_controller.mjs';
import { requireAuth } from '../middleware/auth.mjs';

const router = express.Router();

// Endpoint per utente corrente
router.get('/me', requireAuth, getCurrentUser);
router.get('/me/stats', requireAuth, getUserStats);

export default router;
