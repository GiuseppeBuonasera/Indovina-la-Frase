import { getDatabase } from '../db/connection.mjs';
import * as sentenceDao from '../dao/sentence_dao.mjs';
import { calculateTimeRemaining } from './game_controller.mjs';

export async function getRandomSentenceId(req, res) {
  try {
    const db = await getDatabase();
    
    const userId = req.params?.userId || req.user?.id || req.body?.userId || req.sessionID;
    const isGuestUser = !req.user || !req.user.id || (userId && isNaN(parseInt(userId)));
    
    const sentenceId = await sentenceDao.getRandomSentenceId(db, isGuestUser);
    await db.close();
    
    if (!sentenceId) return res.status(404).json({ error: 'No sentences found' });
    res.json({ id: sentenceId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export async function getPhraseById(req, res) {
  let db;
  try {
    const sentenceId = parseInt(req.params.id);
    
    db = await getDatabase();
    const phrase = await sentenceDao.getPhraseById(db, sentenceId);
    
    if (!phrase) {
      return res.status(404).json({ error: 'Sentence not found' });
    }

    let maskedPhrase;
    let timeInfo = null;
    
    // Ottieni l'ID utente (autenticato o guest)
    const userId = req.user?.id || req.sessionID;
    
    if (userId) {
      try {
        const gameDao = await import('../dao/game_dao.mjs');
        const game = await gameDao.getCurrentGame(db, userId);
        
        if (game && game.lettere_usate) {
          const usedLetters = new Set(game.lettere_usate.split(',').filter(l => l.trim()));
          maskedPhrase = phrase.split('').map(char => {
            if (char === ' ') return ' ';
            if (!/[A-Za-z]/.test(char)) return char;
            return usedLetters.has(char.toUpperCase()) ? char : '_';
          }).join('');
          timeInfo = calculateTimeRemaining(game.created_at);
        } else {
          // Nessuna partita: tutto mascherato
          maskedPhrase = phrase.split('').map(char => {
            if (char === ' ') return ' ';
            if (!/[A-Za-z]/.test(char)) return char;
            return '_';
          }).join('');
        }
      } catch (error) {
        // Fallback: tutto mascherato
        maskedPhrase = phrase.split('').map(char => {
          if (char === ' ') return ' ';
          if (!/[A-Za-z]/.test(char)) return char;
          return '_';
        }).join('');
      }
    } else {
      // Senza utente: tutto mascherato
      maskedPhrase = phrase.split('').map(char => {
        if (char === ' ') return ' ';
        if (!/[A-Za-z]/.test(char)) return char;
        return '_';
      }).join('');
    }
    
    res.json({ 
      id: sentenceId, 
      phrase,
      maskedPhrase,
      length: phrase.length,
      timer: timeInfo ? {
        secondsRemaining: timeInfo.secondsRemaining,
        secondsElapsed: timeInfo.secondsElapsed,
        gameStartTime: timeInfo.gameStartTime
      } : null
    });
  } catch (err) {
    console.error('Error in getPhraseById:', err);
    res.status(500).json({ error: err.message });
  } finally {
    if (db) {
      try {
        await db.close();
      } catch (closeError) {
        console.error('Error closing database:', closeError);
      }
    }
  }
}