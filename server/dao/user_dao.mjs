
import crypto from 'crypto';

export async function updateUserCoins(db, userId, coins) {
  return new Promise((resolve, reject) => {
    const validCoins = coins < 0 ? 0 : coins;
    
    db.run(
      'UPDATE users SET coins = ? WHERE id = ?',
      [validCoins, userId],
      function(err) {
        if (err) reject(err);
        else resolve({ changes: this.changes });
      }
    );
  });
}

export async function incrementUserGames(db, userId) {
  return new Promise((resolve, reject) => {
    db.run(
      'UPDATE users SET games = games + 1 WHERE id = ?',
      [userId],
      function(err) {
        if (err) reject(err);
        else resolve({ changes: this.changes });
      }
    );
  });
}

export async function getUserById(db, userId) {
  return new Promise((resolve, reject) => {
    db.get(
      'SELECT * FROM users WHERE id = ?',
      [userId],
      function(err, row) {
        if (err) reject(err);
        else resolve(row);
      }
    );
  });
}

export async function authenticateUser(db, username, password) {
  return new Promise((resolve, reject) => {
    db.get(
      'SELECT * FROM users WHERE username = ?',
      [username],
      function(err, user) {
        if (err) {
          reject(err);
        } else if (!user) {
          resolve(null);
        } else {
          const calculatedHash = crypto.createHash('sha256').update(password + user.salt).digest('hex');
          
          if (calculatedHash === user.password) {
            resolve(user);
          } else {
            resolve(null);
          }
        }
      }
    );
  });
}