export function isGuestUser(userId) {
  return userId && isNaN(parseInt(userId));
}

// Helper function per normalizzare user ID
export function normalizeUserId(userId) {
  if (isGuestUser(userId)) {
    return userId; 
  }
  return parseInt(userId); 
}


export async function getCurrentGame(db, userId) {
  const normalizedUserId = normalizeUserId(userId);
  return new Promise((resolve, reject) => {
    db.get(
      'SELECT * FROM games WHERE user_id = ?',
      [normalizedUserId],
      function(err, row) {
        if (err) reject(err);
        else resolve(row);
      }
    );
  });
}


export async function createOrUpdateGame(db, userId, phraseId) {
  const normalizedUserId = normalizeUserId(userId);
  
  return new Promise((resolve, reject) => {
    db.run(
      'DELETE FROM games WHERE user_id = ?',
      [normalizedUserId],
      function(deleteErr) {
        if (deleteErr) {
          reject(deleteErr);
          return;
        }
        
        // Poi crea la nuova partita
        db.run(
          'INSERT INTO games (user_id, phrase_id, vocale_usata) VALUES (?, ?, 0)',
          [normalizedUserId, phraseId],
          function(insertErr) {
            if (insertErr) {
              reject(insertErr);
            } else {
              resolve({ id: this.lastID, changes: this.changes });
            }
          }
        );
      }
    );
  });
}

// Verifica se l'utente ha già usato una vocale nella partita corrente
export async function getVowelUsed(db, userId) {
  const normalizedUserId = normalizeUserId(userId);
  return new Promise((resolve, reject) => {
    db.get(
      'SELECT vocale_usata FROM games WHERE user_id = ?',
      [normalizedUserId],
      function(err, row) {
        if (err) reject(err);
        else resolve(row ? Boolean(row.vocale_usata) : false);
      }
    );
  });
}

// Imposta che l'utente ha usato una vocale nella partita corrente
export async function setVowelUsed(db, userId) {
  const normalizedUserId = normalizeUserId(userId);
  return new Promise((resolve, reject) => {
    db.run(
      'UPDATE games SET vocale_usata = 1 WHERE user_id = ?',
      [normalizedUserId],
      function(err) {
        if (err) reject(err);
        else resolve({ changes: this.changes });
      }
    );
  });
}

// Termina e rimuove la partita corrente dell'utente
export async function endGame(db, userId) {
  const normalizedUserId = normalizeUserId(userId);
  return new Promise((resolve, reject) => {
    db.run(
      'DELETE FROM games WHERE user_id = ?',
      [normalizedUserId],
      function(err) {
        if (err) reject(err);
        else resolve({ changes: this.changes });
      }
    );
  });
}

// Pulisce le partite scadute 
export async function cleanupExpiredGames(db) {
  return new Promise((resolve, reject) => {
    db.run(
      "DELETE FROM games WHERE created_at < datetime('now', 'localtime', '-61 seconds')",
      [],
      function(err) {
        if (err) reject(err);
        else resolve({ deletedCount: this.changes });
      }
    );
  });
}

// Aggiorna le lettere usate nella partita corrente
export async function updateUsedLetters(db, userId, lettereUsate) {
  const normalizedUserId = normalizeUserId(userId);
  return new Promise((resolve, reject) => {
    db.run(
      'UPDATE games SET lettere_usate = ? WHERE user_id = ?',
      [lettereUsate, normalizedUserId],
      function(err) {
        if (err) reject(err);
        else resolve({ changes: this.changes });
      }
    );
  });
}