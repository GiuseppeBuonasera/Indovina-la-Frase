import { getDatabase } from '../db/connection.mjs';
import * as userDao from '../dao/user_dao.mjs';

export async function getCurrentUser(req, res) {
  if (!req.user) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  
  const { password, salt, ...userResponse } = req.user;
  res.json(userResponse);
}

export async function getUserStats(req, res) {
  try {
    const db = await getDatabase();
    const user = await userDao.getUserById(db, req.user.id);
    await db.close();
    
    if (!user) return res.status(404).json({ error: 'User not found' });
    
    res.json({ 
      id: user.id,
      username: user.username,
      coins: user.coins,
      games: user.games || 0
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}