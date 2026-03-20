import express from 'express';
import {
  getRandomSentenceId,
  getPhraseById
} from '../controller/sentence_controller.mjs';
import { optionalAuth } from '../middleware/auth.mjs';

const router = express.Router();

// Route per gestione frasi (accessibili a tutti)
router.get('/random', optionalAuth, getRandomSentenceId);
router.get('/:id', optionalAuth, getPhraseById);

export default router;
