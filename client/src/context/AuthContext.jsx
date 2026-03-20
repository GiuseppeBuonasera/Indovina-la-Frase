import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import { login as apiLogin, logout as apiLogout, getUserInfo } from '../services/api';

// Utility per gestire errori di rete
const handleNetworkError = (error) => {
  if (error.message === 'Session expired') {
    console.warn('Session expired');
    return;
  }
  
  if (error.message === 'Failed to fetch' || error.code === 'NETWORK_ERROR') {
    console.error('Network error:', error);
    return;
  }
  
  console.error('Unknown error:', error);
};

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Verifica se l'utente è già autenticato all'avvio
  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    try {
      const userData = await getUserInfo();
      setUser(userData);
    } catch (error) {
      handleNetworkError(error);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const login = async (username, password) => {
    try {
      const userData = await apiLogin({ username, password });
      setUser(userData);
      return { success: true, user: userData };
    } catch (error) {
      handleNetworkError(error);
      return { 
        success: false, 
        error: error.message || 'Login failed' 
      };
    }
  };

  const loginAsGuest = () => {
    const guestUser = {
      username: 'Ospite',
      coins: 100,
      isGuest: true,
      id: 'guest_' + Date.now()
    };
    setUser(guestUser);
    return { success: true, user: guestUser };
  };

  const logout = async () => {
    try {
      // Solo se non è un ospite, chiama l'API di logout
      if (user && !user.isGuest) {
        // Prima di fare logout, cancella eventuali partite in corso (abbandona partita)
        try {
          // Importa deleteGame dinamicamente per evitare dipendenze circolari
          const apiModule = await import('../services/api');
          await apiModule.deleteGame(user.id, user);
          // Logout silenzioso - nessun log necessario
        } catch (gameError) {
          // Ignora errori se non c'è partita da cancellare (404 è normale)
          if (gameError.message.includes('404') || 
              gameError.message.includes('not found') || 
              gameError.message.includes('No active game found')) {
            // Nessuna partita in corso da cancellare al logout
          } else {
            console.warn('Errore nella cancellazione partita al logout:', gameError.message);
          }
        }
        
        await apiLogout();
      }
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setUser(null);
    }
  };

  // Funzione per aggiornare le monete dell'utente in tempo reale
  const updateUserCoins = useCallback((newCoins) => {
    setUser(prevUser => {
      if (prevUser) {
        return { ...prevUser, coins: Number(newCoins) || 0 };
      }
      return prevUser;
    });
  }, []);

  const value = {
    user,
    loading,
    login,
    loginAsGuest,
    logout,
    checkAuthStatus,
    updateUserCoins
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
