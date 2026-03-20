import passport from 'passport';
import '../auth/passport-config.mjs'; // Importa la configurazione

// Login con Passport.js
export function login(req, res, next) {
  passport.authenticate('local', (err, user, info) => {
    if (err) return next(err);
    if (!user) return res.status(401).json({ error: info?.message || 'Credenziali non valide' });
    req.logIn(user, (err) => {
      if (err) return next(err);
      
      // Rimuovi password e salt dalla risposta
      const { password, salt, ...userResponse } = user;
      res.json({ 
        message: 'Login effettuato', 
        user: userResponse,
        success: true 
      });
    });
  })(req, res, next);
}

// Logout
export function logout(req, res) {
  req.logout((err) => {
    if (err) return res.status(500).json({ error: 'Errore durante il logout' });
    req.session.destroy((err) => {
      if (err) return res.status(500).json({ error: 'Errore pulizia sessione' });
      res.clearCookie('connect.sid');
      res.json({ 
        message: 'Logout effettuato con successo', 
        success: true 
      });
    });
  });
}
