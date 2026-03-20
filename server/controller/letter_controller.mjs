import { getDatabase } from '../db/connection.mjs';
import * as letterDao from '../dao/letter_dao.mjs';
import * as gameDao from '../dao/game_dao.mjs';
import * as sentenceDao from '../dao/sentence_dao.mjs';
import * as userDao from '../dao/user_dao.mjs';
import { calculateTimeRemaining, GAME_TIMER_SECONDS } from './game_controller.mjs';

// Costanti
const VOWELS = ['A', 'E', 'I', 'O', 'U'];


function getUserId(req) {
  if (req.user && req.user.id) {
    // Utente autenticato: usa l'ID numerico
    return req.user.id;
  } else if (req.body && req.body.userId) {
    // Ospite: usa l'ID passato nel body
    return req.body.userId;
  } else {
    // Fallback: usa il session ID
    return req.sessionID;
  }
}

// Helper per verificare se è un ospite
function isGuestUser(userId) {
  return userId && isNaN(parseInt(userId));
}

export async function getAllLetters(req, res) {
  try {
    const db = await getDatabase();
    const letters = await letterDao.getAllLetters(db);
    await db.close();
    
    res.json(letters);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// Endpoint sicuro per acquistare una lettera (funziona per utenti autenticati e ospiti)
export async function buyLetter(req, res) {
  try {
    const { letter } = req.body;
    const userId = getUserId(req);
    const isGuest = isGuestUser(userId);
    
    if (!letter || !/^[A-Za-z]$/.test(letter)) {
      return res.status(400).json({ error: 'Lettera non valida' });
    }
    
    const normalizedLetter = letter.toUpperCase();
    const db = await getDatabase();
    
    //Verifica che l'utente abbia una partita in corso
    const game = await gameDao.getCurrentGame(db, userId);
    if (!game) {
      await db.close();
      return res.status(400).json({ error: 'Nessuna partita in corso' });
    }

    // Verifica che il tempo non sia scaduto (con tolleranza per sincronizzazione)
    const gameTimeInfo = calculateTimeRemaining(game.created_at);
    if (gameTimeInfo.secondsElapsed > (GAME_TIMER_SECONDS + 10)) { 
      await db.close();
      return res.status(400).json({ 
        error: 'Tempo scaduto',
        timeExpired: true,
        secondsElapsed: gameTimeInfo.secondsElapsed,
        message: 'Il tempo per questo gioco è terminato.'
      });
    }
    
    //  Verifica che la lettera non sia già stata usata
    const usedLetters = game.lettere_usate ? game.lettere_usate.split(',').filter(l => l.trim()) : [];
    if (usedLetters.includes(normalizedLetter)) {
      await db.close();
      return res.status(400).json({ error: 'Lettera già usata' });
    }
    
    //  Se è una vocale, verifica che non sia già stata usata una vocale
    if (VOWELS.includes(normalizedLetter)) {
      const vowelAlreadyUsed = await gameDao.getVowelUsed(db, userId);
      if (vowelAlreadyUsed) {
        await db.close();
        return res.status(400).json({ error: 'Hai già usato una vocale in questa partita' });
      }
    }
    
    //  Ottieni il costo della lettera
    const letterCost = await letterDao.getLetterScore(db, normalizedLetter);
    if (letterCost === null) {
      await db.close();
      return res.status(400).json({ error: 'Lettera non trovata' });
    }
    
    // Ottieni la frase per verificare se la lettera è presente
    const phrase = await sentenceDao.getPhraseById(db, game.phrase_id);
    if (!phrase) {
      await db.close();
      return res.status(400).json({ error: 'Frase non trovata' });
    }
    
    const isPresent = phrase.toUpperCase().includes(normalizedLetter);
    const baseCost = letterCost;
    const finalCost = isPresent ? baseCost : baseCost * 2;
    
    let newCoins = 0;
    
  
    if (!isGuest) {
      const user = await userDao.getUserById(db, req.user.id);
      newCoins = Math.max(0, user.coins - finalCost); // Non andare sotto zero
      await userDao.updateUserCoins(db, req.user.id, newCoins);
    }
    const newUsedLetters = [...usedLetters, normalizedLetter].join(',');
    await gameDao.updateUsedLetters(db, userId, newUsedLetters);
    
    // Se è una vocale, marca come usata
    if (VOWELS.includes(normalizedLetter)) {
      await gameDao.setVowelUsed(db, userId, true);
    }
    
    // Calcola la nuova versione mascherata della frase
    const allUsedLetters = new Set([...usedLetters, normalizedLetter]);
    const maskedPhrase = phrase.split('').map(char => {
      if (char === ' ') return ' ';
      if (!/[A-Za-z]/.test(char)) return char;
      return allUsedLetters.has(char.toUpperCase()) ? char : '_';
    }).join('');
    
    // Calcola informazioni timer per la risposta
    const timeInfo = calculateTimeRemaining(game.created_at);
    
    await db.close();
    
    res.json({
      success: true,
      letter: normalizedLetter,
      isPresent,
      cost: finalCost,
      newCoins,
      maskedPhrase,
      occurrences: isPresent ? phrase.toUpperCase().split('').map((c, i) => c === normalizedLetter ? i : -1).filter(i => i !== -1) : [],
      timer: {
        secondsRemaining: timeInfo.secondsRemaining,
        secondsElapsed: timeInfo.secondsElapsed,
        gameStartTime: timeInfo.gameStartTime
      }
    });
    
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}