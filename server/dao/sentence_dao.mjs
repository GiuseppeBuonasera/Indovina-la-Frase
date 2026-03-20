export async function getRandomSentenceId(db, isDemoMode = false) {
  return new Promise((resolve, reject) => {
    let query;
    if (isDemoMode) {
      query = 'SELECT id FROM sentences WHERE id BETWEEN 1 AND 3 ORDER BY RANDOM() LIMIT 1';
    } else {
      query = 'SELECT id FROM sentences WHERE id > 3 ORDER BY RANDOM() LIMIT 1';
    }
    
    db.get(query, function(err, row) {
      if (err) reject(err);
      else resolve(row ? row.id : null);
    });
  });
}

export async function getPhraseById(db, sentenceId) {
  return new Promise((resolve, reject) => {
    db.get(
      'SELECT phrase FROM sentences WHERE id = ?',
      [sentenceId],
      function(err, row) {
        if (err) reject(err);
        else resolve(row ? row.phrase : null);
      }
    );
  });
}