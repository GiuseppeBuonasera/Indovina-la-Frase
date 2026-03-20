import passport from 'passport';
import { Strategy as LocalStrategy } from 'passport-local';
import { getDatabase } from '../db/connection.mjs';
import { getUserById, authenticateUser } from '../dao/user_dao.mjs';

// Configurazione della strategia locale (username + password)
passport.use(new LocalStrategy({
  usernameField: 'username',  
  passwordField: 'password'
}, async (username, password, done) => {
  try {
    const db = await getDatabase();
    const user = await authenticateUser(db, username, password);
    await db.close();
    
    if (!user) {
      return done(null, false, { message: 'Username o password non validi' });
    }
    return done(null, user);
  } catch (error) {
    return done(error);
  }
}));

// Serializzazione dell'utente nella sessione (salva solo l'ID)
passport.serializeUser((user, done) => {
  done(null, user.id);
});

// Deserializzazione dell'utente dalla sessione (ricarica i dati dall'ID)
passport.deserializeUser(async (id, done) => {
  try {
    const db = await getDatabase();
    const user = await getUserById(db, id);
    await db.close();
    
    if (user) {
      const { password: _, salt: __, ...userWithoutPassword } = user;
      done(null, userWithoutPassword);
    } else {
      done(null, false);
    }
  } catch (error) {
    done(error);
  }
});

export default passport;
