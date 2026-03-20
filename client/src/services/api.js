const API_BASE_URL = '/api';


const isGuestUser = (user) => {
  return !user || user.isGuest || !user.id;
};

const fetchWithAuth = async (url, options = {}) => {
  const config = {
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      ...options.headers,
    },
    credentials: 'include',
    ...options,
  };

  const response = await fetch(`${API_BASE_URL}${url}`, config);

  if (response.status === 401) {
    throw new Error('Session expired');
  }

  if (!response.ok) {
    let errorData;
    try {
      errorData = await response.json();
    } catch {
      errorData = { error: 'Request failed' };
    }
    throw new Error(errorData.error || 'Request failed');
  }

  return response.json();
};

const fetchWithoutAuth = async (url, options = {}) => {
  const config = {
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      ...options.headers,
    },
    credentials: 'include', 
    ...options,
  };

  const response = await fetch(`${API_BASE_URL}${url}`, config);

  if (!response.ok) {
    let errorData;
    try {
      errorData = await response.json();
    } catch {
      errorData = { error: 'Request failed' };
    }
    throw new Error(errorData.error || 'Request failed');
  }

  return response.json();
};

// Auth functions
export const login = async (credentials) => {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
    credentials: 'include', 
    body: JSON.stringify(credentials),
  });

  if (!response.ok) {
    let data;
    try {
      data = await response.json();
    } catch {
      data = { error: 'Login failed' };
    }
    throw new Error(data.error || 'Login failed');
  }

  const data = await response.json();
  return data.user;
};

export const logout = async () => {
  await fetch(`${API_BASE_URL}/auth/logout`, {
    method: 'POST',
    credentials: 'include',
  });
};

export const getUserInfo = async () => {
  // Chiamata diretta per evitare eccezioni su 401 (normale al caricamento pagina)
  const response = await fetch(`${API_BASE_URL}/users/me`, {
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    },
    credentials: 'include',
  });

  if (response.status === 401) {
    // Sessione non valida - normale al caricamento
    return null;
  }

  if (!response.ok) {
    let errorData;
    try {
      errorData = await response.json();
    } catch {
      errorData = { error: 'Request failed' };
    }
    throw new Error(errorData.error || 'Request failed');
  }

  return response.json();
};


export const getRandomSentenceId = async () => {
  return await fetchWithAuth('/sentences/random');
};

export const getSentenceById = async (sentenceId) => {
  return await fetchWithAuth(`/sentences/${sentenceId}`);
};

export const getAllLetters = async () => {
  return await fetchWithAuth('/letters');
};

export const buyLetterUnified = async (letter, user = null) => {
  if (isGuestUser(user)) {
    // Ospite: usa endpoint guest e passa l'ID dell'utente
    return await fetchWithoutAuth('/letters/guest/buy', {
      method: 'POST',
      body: JSON.stringify({ letter, userId: user.id }),
    });
  } else {
    // Utente autenticato: usa endpoint normale
    return await fetchWithAuth('/letters/buy', {
      method: 'POST',
      body: JSON.stringify({ letter }),
    });
  }
};

// Funzione unificata per creare giochi (utenti autenticati e ospiti)
export const createGame = async (userId, sentenceId, user = null) => {
  if (isGuestUser(user)) {
    // Ospite: usa endpoint guest e passa l'ID dell'utente
    return await fetchWithoutAuth('/games/guest/start', {
      method: 'POST',
      body: JSON.stringify({ phraseId: sentenceId, userId: user.id }),
    });
  } else {
    // Utente autenticato: usa endpoint con userId
    return await fetchWithAuth(`/games/start/${userId}`, {
      method: 'POST',
      body: JSON.stringify({ phraseId: sentenceId }),
    });
  }
};


// Funzione unificata per terminare gioco (utenti autenticati e ospiti)
export const deleteGame = async (userId, user = null) => {
  if (isGuestUser(user)) {
    // Ospite: usa endpoint guest con ID
    return await fetchWithoutAuth('/games/guest/end', {
      method: 'DELETE',
      body: JSON.stringify({ userId: user.id }),
    });
  } else {
    // Utente autenticato: usa endpoint con userId
    return await fetchWithAuth(`/games/end/${userId}`, {
      method: 'DELETE',
    });
  }
};

// Users functions
export const getUserStats = async () => {
  return await fetchWithAuth(`/users/me/stats`);
};



export const getGameStatus = async (userId, user = null) => {
  try {
    let data;
    if (isGuestUser(user)) {
      // Per ospiti, usa endpoint guest corretto con ID
      data = await fetchWithoutAuth(`/games/guest/status?userId=${encodeURIComponent(user.id)}`);
    } else {
      // Per utenti autenticati, usa nuovo endpoint unificato
      data = await fetchWithAuth(`/games/status/${userId}`);
    }
    return data;
  } catch (error) {
    throw new Error(`Errore nel recupero stato gioco: ${error.message}`);
  }
};



export const executeGameAction = async (userId, action, payload = {}, user = null) => {
  try {
    let data;
    if (isGuestUser(user)) {
      
      data = await fetchWithoutAuth('/games/guest/action', {
        method: 'POST',
        body: JSON.stringify({ action, userId: user.id, ...payload })
      });
    } else {
      
      data = await fetchWithAuth(`/games/action/${userId}`, {
        method: 'POST',
        body: JSON.stringify({ action, ...payload })
      });
    }
    return data;
  } catch (error) {
    throw new Error(`Errore nell'esecuzione azione ${action}: ${error.message}`);
  }
};

export default {
  login,
  logout,
  getUserInfo,
  getUserStats,
  getRandomSentenceId,
  getSentenceById,
  getAllLetters,
  buyLetterUnified, 
  createGame,
  deleteGame,
  getGameStatus,
  executeGameAction
};