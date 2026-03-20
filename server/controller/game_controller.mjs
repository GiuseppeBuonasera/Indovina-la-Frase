import { getDatabase } from '../db/connection.mjs';
import * as gameDao from '../dao/game_dao.mjs';
import * as userDao from '../dao/user_dao.mjs';

const GAME_TIMER_SECONDS = 61;
const CLIENT_TIMER_SECONDS = 60;
const SCORING_CONFIG = {
  GUESS_BONUS: 100,
  TIMEOUT_PENALTY: 20
};


function getUserId(req) {
  // Priorità: parametri URL > body > query params > session ID
  return req.params?.userId || 
         req.user?.id || 
         req.body?.userId || 
         req.query?.userId || 
         req.sessionID;
}

// Helper per gestione database con auto-close
async function withDatabase(operation) {
  const db = await getDatabase();
  try {
    return await operation(db);
  } finally {
    await db.close();
  }
}

// Helper per validazione parametri comuni
function validateGameRequest(req, requiredFields = []) {
  const userId = req.params.userId || getUserId(req);
  if (!userId) {
    return { error: 'userId is required', status: 400 };
  }
  
  for (const field of requiredFields) {
    if (req.body[field] === undefined) {
      return { error: `${field} is required`, status: 400 };
    }
  }
  
  return { userId, valid: true };
}

/**
 * Calcola il tempo rimanente per un gioco
 */
function calculateTimeRemaining(createdAt) {
  if (!createdAt) {
    return { isExpired: true, secondsRemaining: 0, secondsElapsed: 0 };
  }

  const [datePart, timePart] = createdAt.split(' ');
  const [year, month, day] = datePart.split('-').map(Number);
  const [hours, minutes, seconds] = timePart.split(':').map(Number);
  
  const gameStartTime = new Date(year, month - 1, day, hours, minutes, seconds);
  const currentTime = new Date();
  const secondsElapsed = Math.floor((currentTime - gameStartTime) / 1000);
  const serverSecondsRemaining = Math.max(0, GAME_TIMER_SECONDS - secondsElapsed);

  const clientSecondsRemaining = Math.min(serverSecondsRemaining, CLIENT_TIMER_SECONDS);
  
  return {
    isExpired: secondsElapsed >= GAME_TIMER_SECONDS,
    secondsRemaining: clientSecondsRemaining, // Client vede max 60
    secondsElapsed,
    gameStartTime: gameStartTime.toISOString(),
    currentTime: currentTime.toISOString()
  };
}

function isActionAllowed(createdAt) {
  return !calculateTimeRemaining(createdAt).isExpired;
}

// Helper per incrementare statistiche utente
async function incrementUserStats(db, req) {
  if (req.user?.id && typeof req.user.id === 'number') {
    await userDao.incrementUserGames(db, req.user.id);
    return true;
  }
  return false;
}

// Helper per aggiornare monete utente
async function updateUserCoins(db, req, amount) {
  if (req.user?.id && typeof req.user.id === 'number') {
    const user = await userDao.getUserById(db, req.user.id);
    const newCoins = Math.max(0, user.coins + amount);
    await userDao.updateUserCoins(db, req.user.id, newCoins);
    return { oldCoins: user.coins, newCoins };
  }
  return { oldCoins: 0, newCoins: 0 };
}

export async function startNewGame(req, res) {
  try {
    const validation = validateGameRequest(req, ['phraseId']);
    if (!validation.valid) {
      return res.status(validation.status).json({ error: validation.error });
    }

    const result = await withDatabase(async (db) => {
      await gameDao.cleanupExpiredGames(db);
      
      const gameResult = await gameDao.createOrUpdateGame(db, validation.userId, parseInt(req.body.phraseId));
      await incrementUserStats(db, req);
      return gameResult;
    });
    
    res.status(201).json({ id: result.id, message: 'New game started' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export async function endGame(req, res) {
  try {
    const validation = validateGameRequest(req);
    if (!validation.valid) {
      return res.status(validation.status).json({ error: validation.error });
    }

    const result = await withDatabase(async (db) => {
      const deleteResult = await gameDao.endGame(db, validation.userId);
      if (deleteResult.changes > 0) {
        await incrementUserStats(db, req);
      }
      return deleteResult;
    });
    
    const message = result.changes > 0 ? 'Game ended and removed' : 'No active game to end';
    res.json({ message, gamesIncremented: result.changes > 0 });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export async function executeGameAction(req, res) {
  try {
    const userId = getUserId(req);
    
    // Formato unificato: action + dati aggiuntivi nel body
    const action = req.body.action;
    const data = { ...req.body };
    delete data.action; // Rimuovi 'action' dai dati
    
    if (!action) {
      return res.status(400).json({ error: 'Action parameter is required' });
    }
    
    const result = await withDatabase(async (db) => {
      const game = await gameDao.getCurrentGame(db, userId);
      if (!game) {
        if (action === 'timeout') {
          return {
            success: false,
            message: 'Partita già scaduta o completata',
            alreadyHandled: true
          };
        }
        throw new Error('Nessuna partita in corso');
      }

      const timeInfo = calculateTimeRemaining(game.created_at);
      return await executeGameActionInternal(req, db, game, timeInfo, action, data);
    });

    res.json(result);

  } catch (err) {
    if (err.message === 'Nessuna partita in corso') {
      return res.status(404).json({ error: err.message });
    }
    res.status(500).json({ error: err.message });
  }
}

async function executeGameActionInternal(req, db, game, timeInfo, action, data) {
  const userId = getUserId(req);
  
  const actionHandlers = {
    complete: () => handleGameCompletion(req, db, game, timeInfo, data.completionType),
    guess: () => handlePhraseGuess(req, db, game, timeInfo, data.guess),
    timeout: () => handleGameTimeout(req, db, game, timeInfo),
    abandon: () => handleGameAbandon(req, db, userId)
  };

  const handler = actionHandlers[action];
  if (!handler) {
    throw new Error('Azione non valida');
  }

  return await handler();
}

async function handleGameCompletion(req, db, game, timeInfo, completionType) {
  if (timeInfo.isExpired) {
    throw new Error('Tempo scaduto');
  }

  let bonusAmount = 0;
  if (completionType === 'guess') {
    bonusAmount = SCORING_CONFIG.GUESS_BONUS; 
  }

  const coinsResult = await updateUserCoins(db, req, bonusAmount);
  await incrementUserStats(db, req);
  await gameDao.endGame(db, getUserId(req));

  return {
    success: true,
    completionType,
    bonusAmount,
    newCoins: coinsResult.newCoins,
    timeRemaining: timeInfo.secondsRemaining,
    message: `Complimenti! Hai vinto ${bonusAmount} monete!`
  };
}

async function handlePhraseGuess(req, db, game, timeInfo, guess) {
  if (timeInfo.isExpired) {
    throw new Error('Tempo scaduto');
  }

  if (!guess || typeof guess !== 'string') {
    throw new Error('Frase richiesta');
  }

  const sentenceDao = await import('../dao/sentence_dao.mjs');
  const phrase = await sentenceDao.getPhraseById(db, game.phrase_id);
  
  if (!phrase) {
    throw new Error('Frase non trovata');
  }

  const isCorrect = guess.trim().toLowerCase() === phrase.toLowerCase();
  
  if (isCorrect) {
    return await handleGameCompletion(req, db, game, timeInfo, 'guess');
  }
  
  return {
    success: false,
    isCorrect: false,
    message: 'Frase errata, riprova!',
    timer: {
      secondsRemaining: timeInfo.secondsRemaining,
      secondsElapsed: timeInfo.secondsElapsed
    }
  };
}

async function handleGameTimeout(req, db, game, timeInfo) {
  if (timeInfo.secondsRemaining > 5) {
    return {
      error: 'Il tempo non è ancora scaduto',
      secondsRemaining: timeInfo.secondsRemaining 
    };
  }

  const penaltyAmount = req.user?.id ? 
    Math.min(SCORING_CONFIG.TIMEOUT_PENALTY, (await userDao.getUserById(db, req.user.id)).coins) : 0;
  
  const coinsResult = await updateUserCoins(db, req, -penaltyAmount);
  await incrementUserStats(db, req);
  await gameDao.endGame(db, getUserId(req));

  return {
    success: true,
    penaltyAmount,
    newCoins: coinsResult.newCoins,
    timeExpired: true,
    message: `Tempo scaduto! Penalità: ${penaltyAmount} monete.`
  };
}

async function handleGameAbandon(req, db, userId) {
  await incrementUserStats(db, req);
  await gameDao.endGame(db, userId);

  return {
    success: true,
    abandoned: true,
    message: 'Partita abbandonata senza penalità.'
  };
}

export async function getGameStatus(req, res) {
  try {
    const userId = getUserId(req);
    
    const result = await withDatabase(async (db) => {
      const game = await gameDao.getCurrentGame(db, userId);
      
      if (!game) {
        return { game: null, timer: null, completion: null };
      }

      const timeInfo = calculateTimeRemaining(game.created_at);
      
      let completionInfo = null;
      if (!timeInfo.isExpired) {
        completionInfo = await calculateCompletionInfo(db, game);
      }

      return { game, timeInfo, completionInfo };
    });


    if (req.route.path.includes('/timer')) {
      return res.json(formatTimerResponse(result));
    } else if (req.route.path.includes('/completion')) {
      return res.json(formatCompletionResponse(result));
    }

    // Formato completo
    res.json({
      game: result.game,
      timer: result.timeInfo ? {
        secondsRemaining: result.timeInfo.secondsRemaining,
        secondsElapsed: result.timeInfo.secondsElapsed,
        isExpired: result.timeInfo.isExpired,
        gameStartTime: result.timeInfo.gameStartTime,
        currentTime: result.timeInfo.currentTime
      } : null,
      completion: result.completionInfo,
      message: result.game ? null : 'Nessuna partita in corso'
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// Helper per calcolare info completamento
async function calculateCompletionInfo(db, game) {
  const sentenceDao = await import('../dao/sentence_dao.mjs');
  const phrase = await sentenceDao.getPhraseById(db, game.phrase_id);
  
  if (!phrase) return null;

  const usedLetters = game.lettere_usate 
    ? new Set(game.lettere_usate.split(',').filter(l => l.trim())) 
    : new Set();
  
  const phraseLetters = phrase.toUpperCase().replace(/[^A-Z]/g, '');
  const uniqueLetters = [...new Set(phraseLetters)];
  const isCompleted = uniqueLetters.every(letter => usedLetters.has(letter));
  
  return {
    isCompleted,
    phraseLength: phrase.length,
    uniqueLettersCount: uniqueLetters.length,
    usedLettersCount: usedLetters.size
  };
}

function formatTimerResponse(result) {
  if (!result.game) {
    return { gameId: null, timer: null, message: 'Nessuna partita in corso' };
  }
  
  return {
    gameId: result.game.id,
    timer: {
      secondsRemaining: result.timeInfo.secondsRemaining,
      secondsElapsed: result.timeInfo.secondsElapsed,
      isExpired: result.timeInfo.isExpired
    },
    message: result.timeInfo.isExpired ? 'Tempo scaduto' : null
  };
}

function formatCompletionResponse(result) {
  if (!result.game) {
    return { error: 'Nessuna partita in corso' };
  }
  
  if (result.timeInfo.isExpired) {
    return { isCompleted: false, error: 'Tempo scaduto' };
  }
  
  return {
    isCompleted: result.completionInfo?.isCompleted || false,
    phraseLength: result.completionInfo?.phraseLength,
    uniqueLettersCount: result.completionInfo?.uniqueLettersCount,
    usedLettersCount: result.completionInfo?.usedLettersCount
  };
}

export { calculateTimeRemaining, isActionAllowed, GAME_TIMER_SECONDS, SCORING_CONFIG };
