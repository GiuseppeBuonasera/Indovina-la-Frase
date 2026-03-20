// Middleware di autenticazione
export function requireAuth(req, res, next) {
  if (req.isAuthenticated()) {
    return next();
  }
  res.status(401).json({ error: 'Autenticazione richiesta' });
}

// Middleware per route accessibili a tutti (autenticati e non)
export function optionalAuth(req, res, next) {
  if (req.isAuthenticated && req.isAuthenticated()) {
    next();
  } else {
    req.user = null;
    next();
  }
}

// Middleware per verificare che l'utente abbia monete sufficienti
export function requirePositiveCoins(req, res, next) {
  if (!req.user || req.user.coins <= 0) {
    return res.status(403).json({ error: 'Monete insufficienti per giocare' });
  }
  next();
}
