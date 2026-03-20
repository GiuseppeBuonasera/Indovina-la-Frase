export async function getLetterScore(db, letter) {
  return new Promise((resolve, reject) => {
    db.get(
      'SELECT punteggio FROM lettere WHERE lettera = ?',
      [letter.toUpperCase()],
      function(err, row) {
        if (err) reject(err);
        else resolve(row ? row.punteggio : null);
      }
    );
  });
}


export async function getAllLetters(db) {
  return new Promise((resolve, reject) => {
    db.all(
      'SELECT * FROM lettere ORDER BY lettera',
      function(err, rows) {
        if (err) reject(err);
        else resolve(rows);
      }
    );
  });
}