import express from 'express';
import {
  getAllLetters,
  buyLetter
} from '../controller/letter_controller.mjs';
import { requireAuth } from '../middleware/auth.mjs';

const router = express.Router()

router.get('/', getAllLetters);

// Route per utenti autenticati
router.post('/buy', requireAuth, buyLetter);

// Route per ospiti (senza autenticazione)
router.post('/guest/buy', buyLetter);

export default router;
