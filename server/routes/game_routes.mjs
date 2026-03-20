import express from 'express';
import {
  startNewGame,
  endGame,
  executeGameAction,
  getGameStatus
} from '../controller/game_controller.mjs';
import { requireAuth } from '../middleware/auth.mjs';

const router = express.Router();

router.get('/status/:userId', requireAuth, getGameStatus);

// Gestione partita base
router.post('/start/:userId', requireAuth, startNewGame); // Inizia nuova partita
router.delete('/end/:userId', requireAuth, endGame); // Abbandona partita


router.post('/action/:userId', requireAuth, executeGameAction);
// Stato completo ospite
router.get('/guest/status', getGameStatus);

// Gestione partita ospite
router.post('/guest/start', startNewGame); // Inizia nuova partita ospite
router.delete('/guest/end', endGame); // Termina partita ospite


router.post('/guest/action', executeGameAction);

export default router;
