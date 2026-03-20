import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import logoImage from '../assets/images/Logo.png';
import { 
  getRandomSentenceId, 
  getSentenceById, 
  getAllLetters,
  buyLetterUnified,
  createGame,
  deleteGame,
  getGameStatus,
  executeGameAction
} from '../services/api';

const GAME_CONFIG = {
  TIMER: 60,
  SYNC_INTERVAL: 5000, 
  ERROR_DISPLAY_TIME: 5000
};

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const VOWELS = new Set(['A', 'E', 'I', 'O', 'U']);

const GameTimer = React.memo(({ timeRemaining, getTimeColor, formatTime }) => (
  <div style={{
    textAlign: 'right',
    minWidth: '150px',
    flexShrink: 0
  }}>
    <div style={{
      fontSize: '28px',
      fontWeight: 'bold',
      marginBottom: '5px',
      textShadow: '1px 1px 0 rgba(255,255,255,0.8)',
      whiteSpace: 'nowrap',
      color: getTimeColor
    }}>
      ⏱️ {formatTime}
    </div>
  </div>
));

const GameStats = React.memo(({ usedLetters, hasFoundVowel }) => (
  <div style={{
    fontSize: '12px',
    color: '#4a5568',
    opacity: 0.8,
    whiteSpace: 'nowrap'
  }}>
    📝 {usedLetters.size} lettere • 
    🎵 {hasFoundVowel ? 'Vocale ✓' : 'Nessuna vocale'}
  </div>
));

const PhraseDisplay = React.memo(({ phrase, style }) => (
  <div style={{
    textAlign: 'center',
    margin: '25px 0',
    padding: '30px',
    background: 'linear-gradient(135deg, rgba(41, 182, 246, 0.1), rgba(102, 187, 106, 0.1))',
    border: '2px solid rgba(41, 182, 246, 0.3)',
    borderRadius: '20px',
    boxShadow: '0 8px 20px rgba(41, 182, 246, 0.15)',
    ...style
  }}>
    <div style={{
      fontSize: '32px',
      fontFamily: "'Fredoka One', monospace",
      letterSpacing: '4px',
      color: '#1a365d',
      fontWeight: 'bold',
      lineHeight: '1.5',
      textShadow: '1px 1px 0 rgba(255,255,255,0.8)'
    }}>
      {phrase}
    </div>
  </div>
));

const LetterButton = React.memo(({ 
  letter, 
  isUsed, 
  isPresent, 
  isAbsent, 
  isVowel, 
  canUseVowel, 
  cost, 
  isGuestUser, 
  shouldShowCosts,
  isProcessingLetter, 
  onLetterClick 
}) => {
  const isDisabled = isUsed || (isVowel && !canUseVowel);
  
  const buttonStyle = useMemo(() => {
    let background;
    if (isPresent) {
      background = 'linear-gradient(135deg, #4CAF50, #388E3C)';
    } else if (isAbsent) {
      background = 'linear-gradient(135deg, #F44336, #D32F2F)';
    } else if (isVowel) {
      background = 'linear-gradient(135deg, #FFC107, #FF8F00)';
    } else {
      background = 'linear-gradient(135deg, #29B6F6, #1976D2)';
    }
    
    return {
      padding: '15px 8px',
      borderRadius: '12px',
      border: 'none',
      cursor: isDisabled ? 'not-allowed' : 'pointer',
      fontWeight: 'bold',
      fontSize: '14px',
      transition: 'all 0.2s ease',
      boxShadow: isDisabled ? 'none' : '0 4px 8px rgba(0,0,0,0.1)',
      background,
      color: 'white',
      opacity: isDisabled ? 0.5 : 1,
      minHeight: '70px',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center'
    };
  }, [isDisabled, isPresent, isAbsent, isVowel]);

  const handleClick = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDisabled && !isProcessingLetter) {
      onLetterClick(letter);
    }
  }, [isDisabled, isProcessingLetter, onLetterClick, letter]);

  const handleMouseOver = useCallback((e) => {
    if (!isDisabled) {
      e.target.style.transform = 'translateY(-2px)';
      e.target.style.boxShadow = '0 6px 12px rgba(0,0,0,0.15)';
    }
  }, [isDisabled]);

  const handleMouseOut = useCallback((e) => {
    if (!isDisabled) {
      e.target.style.transform = 'translateY(0)';
      e.target.style.boxShadow = '0 4px 8px rgba(0,0,0,0.1)';
    }
  }, [isDisabled]);

  return (
    <button
      type="button"
      title={isGuestUser || !shouldShowCosts ? letter : `${letter} - Costo: ${cost || 1} monete`}
      onClick={handleClick}
      disabled={isDisabled || isProcessingLetter}
      style={buttonStyle}
      onMouseOver={handleMouseOver}
      onMouseOut={handleMouseOut}
    >
      <div style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '2px' }}>
        {isPresent ? `${letter} ✓` : isAbsent ? `${letter} ✗` : letter}
      </div>
      {shouldShowCosts && (
        <div style={{ fontSize: '10px', opacity: 0.9 }}>
          {`${cost || 1}💰`}
        </div>
      )}
    </button>
  );
});

// Custom hook per timer ibrido: locale fluido + sincronizzazione server
const useGameTimer = () => {
  const [timeRemaining, setTimeRemaining] = useState(GAME_CONFIG.TIMER);
  const [isActive, setIsActive] = useState(false);
  const timerRef = useRef(null);
  const syncRef = useRef(null);
  const startedRef = useRef(false);

  const start = useCallback((initialSeconds = GAME_CONFIG.TIMER, user = null) => {
    if (startedRef.current) return;
    
    if (timerRef.current) clearInterval(timerRef.current);
    if (syncRef.current) clearInterval(syncRef.current);
    
    setTimeRemaining(initialSeconds);
    setIsActive(true);
    startedRef.current = true;
    
    
    timerRef.current = setInterval(() => {
      setTimeRemaining(prev => Math.max(0, prev - 1));
    }, 1000);
    
    
    if (user && !user.isGuest) {
      syncRef.current = setInterval(async () => {
        try {
          const gameStatus = await getGameStatus(user?.id, user);
          if (gameStatus && gameStatus.timer) {
            const serverRemaining = gameStatus.timer.secondsRemaining;
            
            // Sincronizza solo se c'è una differenza significativa (>3 secondi)
            setTimeRemaining(current => {
              const diff = Math.abs(current - serverRemaining);
              return diff > 3 ? Math.max(0, serverRemaining) : current;
            });
            
            // Controllo scadenza dal server
            if (gameStatus.timer.isExpired && serverRemaining <= 0) {
              setTimeRemaining(0);
            }
          }
        } catch (err) {
          console.warn('Errore sincronizzazione timer:', err);
        }
      }, 7000); 
    }
  }, []);

  const stop = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (syncRef.current) {
      clearInterval(syncRef.current);
      syncRef.current = null;
    }
    setIsActive(false);
    startedRef.current = false;
  }, []);

  const reset = useCallback(() => {
    stop();
    setTimeRemaining(GAME_CONFIG.TIMER);
  }, [stop]);

  const updateTimeRemaining = useCallback((time) => {
    setTimeRemaining(current => {
      // Solo aggiorna se la differenza è significativa (>2 secondi) per evitare flickering
      const timeDiff = Math.abs(current - time);
      if (timeDiff > 2) {
        return Math.max(0, time);
      }
      return current; // Mantieni il valore attuale se la differenza è piccola
    });
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
      if (syncRef.current) {
        clearInterval(syncRef.current);
      }
    };
  }, []);

  return { 
    timeRemaining, 
    isActive, 
    start, 
    stop, 
    reset, 
    setTimeRemaining: updateTimeRemaining 
  };
};

// Custom hook per lo stato del gioco consolidato
const useGameState = () => {
  const [gameData, setGameData] = useState({
    currentSentence: null,
    revealedLetters: new Set(),
    usedLetters: new Set(),
    presentLetters: new Set(),
    absentLetters: new Set(),
    hasUsedVowel: false,
    hasFoundVowel: false,
    gameOver: false,
    isWon: false,
    isAbandoned: false,
    showCorrectPhrase: false,
    guessPhrase: '',
    currentGameId: null,
    noCoinsError: false
  });

  const updateGameData = useCallback((updates) => {
    setGameData(prev => ({ ...prev, ...updates }));
  }, []);

  const resetGame = useCallback(() => {
    setGameData(prev => ({
      ...prev,
      revealedLetters: new Set(),
      usedLetters: new Set(),
      presentLetters: new Set(),
      absentLetters: new Set(),
      hasUsedVowel: false,
      hasFoundVowel: false,
      gameOver: false,
      isWon: false,
      isAbandoned: false,
      showCorrectPhrase: false,
      guessPhrase: '',
      noCoinsError: false
    }));
  }, []);

  return { gameData, updateGameData, resetGame };
};

// Custom hook per i costi delle lettere
const useLetterCosts = () => {
  const [letterCosts, setLetterCosts] = useState(new Map());
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const loadLetterCosts = async () => {
      try {
        const letters = await getAllLetters();
        if (mounted) {
          const costsMap = new Map();
          letters.forEach(letter => {
            costsMap.set(letter.lettera.toUpperCase(), letter.punteggio);
          });
          setLetterCosts(costsMap);
        }
      } catch (err) {
        console.error('Errore nel caricare i costi delle lettere:', err);
        if (mounted) {
          const fallbackCosts = new Map();
          ALPHABET.forEach(letter => {
            fallbackCosts.set(letter, VOWELS.has(letter) ? 10 : 1);
          });
          setLetterCosts(fallbackCosts);
        }
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    };

    loadLetterCosts();
    
    return () => {
      mounted = false;
    };
  }, []);

  return { letterCosts, isLoadingCosts: isLoading };
};

function GamePage() {
  const { user, updateUserCoins: updateUserInContext } = useAuth();
  const navigate = useNavigate();
  const timer = useGameTimer();
  const { gameData, updateGameData, resetGame } = useGameState();
  const { letterCosts, isLoadingCosts } = useLetterCosts();
  const lastClickTimeRef = useRef(0); // Per throttling click lettere
  
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isProcessingLetter, setIsProcessingLetter] = useState(false);

  const isGuestUser = useMemo(() => user && user.isGuest, [user]);
  const isAuthenticatedUser = useMemo(() => user && !user.isGuest, [user]);
  const shouldShowCosts = useMemo(() => isAuthenticatedUser, [isAuthenticatedUser]);
  
  const canAffordLetters = useMemo(() => {
    if (isGuestUser) return true; 
    if (isAuthenticatedUser) return user.coins > 0;
    return false; 
  }, [user, isGuestUser, isAuthenticatedUser]);
  
  const canPlayGame = useMemo(() => 
    user && (isGuestUser || isAuthenticatedUser), 
    [user, isGuestUser, isAuthenticatedUser]
  );

  const formatTime = useCallback((seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }, []);

  const formattedTime = useMemo(() => formatTime(timer.timeRemaining), [formatTime, timer.timeRemaining]);

  const getTimeColor = useMemo(() => {
    if (timer.timeRemaining <= 10) return '#dc3545';
    if (timer.timeRemaining <= 30) return '#ffc107';
    return '#28a745';
  }, [timer.timeRemaining]);

  
  const checkServerWinCondition = useCallback(async () => {
    if (!gameData.currentSentence || gameData.gameOver || !user) return false;
    
    if (timer.timeRemaining <= 2) return false;
    
    try {
     
      const gameStatus = await getGameStatus(user?.id, user);
      return gameStatus.isCompleted;
    } catch (err) {
      console.error('Error checking win condition on server:', err);
      
      // Se l'errore è per tempo scaduto, nessuna partita in corso, o 404, ferma i controlli
      if (err.message.includes('Tempo scaduto') || 
          err.message.includes('Nessuna partita in corso') ||
          err.message.includes('404')) {
        console.warn('Partita non più attiva sul server, fermando controlli vittoria');
        // Marca il gioco come finito per evitare ulteriori controlli
        updateGameData({ gameOver: true });
        return false;
      }
      
      
      const phrase = gameData.currentSentence.phrase || '';
      const phraseLetters = phrase.toUpperCase().replace(/[^A-Z]/g, '');
      const uniqueLetters = new Set(phraseLetters);
      return [...uniqueLetters].every(letter => gameData.revealedLetters.has(letter));
    }
  }, [gameData.currentSentence, gameData.revealedLetters, gameData.gameOver, user, timer.timeRemaining]);

  const renderPhrase = useMemo(() => {
    if (!gameData.currentSentence) return '';
    
    const phraseToRender = gameData.currentSentence.maskedPhrase || gameData.currentSentence.phrase;
    if (!phraseToRender) return '';
    
    if (gameData.showCorrectPhrase) {
      const originalPhrase = gameData.currentSentence.phrase || phraseToRender;
      return originalPhrase.split(' ').map((word, wordIndex) => {
        const renderedWord = word.split('').join(' ');
        return wordIndex < originalPhrase.split(' ').length - 1 
          ? renderedWord + '  |  ' 
          : renderedWord;
      }).join('');
    }
    
    if (gameData.currentSentence.maskedPhrase) {
      return phraseToRender.split(' ').map((word, wordIndex) => {
        const renderedWord = word.split('').join(' ');
        return wordIndex < phraseToRender.split(' ').length - 1 
          ? renderedWord + '  |  ' 
          : renderedWord;
      }).join('');
    }
    
    return phraseToRender.split(' ').map((word, wordIndex) => {
      const renderedWord = word.split('').map(char => {
        if (!/[A-Za-z]/.test(char)) return char;
        
        const upperChar = char.toUpperCase();
        return gameData.revealedLetters.has(upperChar) ? char : '_';
      }).join(' ');
      
      return wordIndex < phraseToRender.split(' ').length - 1 
        ? renderedWord + '  |  ' 
        : renderedWord;
    }).join('');
  }, [gameData.currentSentence, gameData.revealedLetters, gameData.showCorrectPhrase]);

  const handleTimeOut = useCallback(async () => {
    try {
  
      timer.stop();
      updateGameData({
        gameOver: true,
        showCorrectPhrase: true,
        currentGameId: null
      });
      
      // Per utenti autenticati, applica la penalità
      if (isAuthenticatedUser) {
        try {
          const result = await executeGameAction(user.id, 'timeout', {}, user);
          
          if (result.success) {
            updateUserInContext(result.newCoins);
            setError(`⏰ Tempo scaduto! Penalità: ${result.penaltyAmount} monete.`);
          } else if (result.alreadyHandled) {
            // Partita già gestita dal server
            setError('⏰ Tempo scaduto!');
          } else {
            setError('⏰ Tempo scaduto!');
          }
        } catch (timeoutError) {
          if (timeoutError.message.includes('Nessuna partita in corso') || 
              timeoutError.message.includes('già scaduta')) {
            console.log('Partita già terminata, penalità non applicabile');
          } else {
            console.error('Errore applicazione penalità timeout:', timeoutError);
          }
          setError('⏰ Tempo scaduto!');
        }
      } else {
        setError('⏰ Tempo scaduto!');
      }
    } catch (err) {
      console.error('Errore nel gestire il timeout:', err);
      setError('⏰ Tempo scaduto! Errore nel salvare la penalità.');
    }
  }, [timer, user, updateGameData, updateUserInContext, isAuthenticatedUser]);

  const buyLetterHandler = useCallback(async (letter) => {
    if (gameData.gameOver || gameData.usedLetters.has(letter) || isProcessingLetter) {
      return;
    }

    if (VOWELS.has(letter) && gameData.hasFoundVowel) {
      return;
    }

    
    const now = Date.now();
    if (now - lastClickTimeRef.current < 300) { 
      return;
    }
    lastClickTimeRef.current = now;
    
    if (timer.timeRemaining <= 1) {
      setError('⏰ Tempo quasi scaduto! Non è possibile acquistare lettere.');
      return;
    }

    try {
      setIsProcessingLetter(true);
      
      if (!gameData.currentSentence) return;

      let result;
      
      if (isAuthenticatedUser) {
        result = await buyLetterUnified(letter, user);
        
        if (result.success) {
          // Aggiorna le monete dell'utente nel context
          updateUserInContext(result.newCoins);
          
          // Il server restituisce già la frase mascherata aggiornata
          updateGameData({
            currentSentence: { 
              ...gameData.currentSentence, 
              maskedPhrase: result.maskedPhrase 
            }
          });

          // Aggiorna il timer con i dati dal server (solo se necessario per evitare flickering)
          if (result.timer && result.timer.secondsRemaining) {
            timer.setTimeRemaining(result.timer.secondsRemaining);
          }
        }
      } else if (isGuestUser) {
        result = await buyLetterUnified(letter, user);
        
        if (result.success && result.maskedPhrase) {
          // Aggiorna la frase mascherata con i dati dal server
          updateGameData({
            currentSentence: { 
              ...gameData.currentSentence, 
              maskedPhrase: result.maskedPhrase 
            }
          });

          // Aggiorna il timer con i dati dal server (solo se necessario per evitare flickering)
          if (result.timer && result.timer.secondsRemaining) {
            timer.setTimeRemaining(result.timer.secondsRemaining);
          }
        }
      }

      if (result.success) {
        // Aggiorna gli stati locali per la UI
        const newUsedLetters = new Set([...gameData.usedLetters, letter]);
        const newPresentLetters = result.isPresent 
          ? new Set([...gameData.presentLetters, letter])
          : gameData.presentLetters;
        const newAbsentLetters = !result.isPresent 
          ? new Set([...gameData.absentLetters, letter])
          : gameData.absentLetters;
        const newRevealedLetters = result.isPresent 
          ? new Set([...gameData.revealedLetters, letter])
          : gameData.revealedLetters;

        const updates = {
          usedLetters: newUsedLetters,
          presentLetters: newPresentLetters,
          absentLetters: newAbsentLetters,
          revealedLetters: newRevealedLetters
        };

        if (VOWELS.has(letter)) {
          updates.hasUsedVowel = true;
          if (result.isPresent) {
            updates.hasFoundVowel = true;
          }
        }

        updateGameData(updates);
      }
    } catch (err) {
      console.error('Errore nell\'acquisto della lettera:', err);
      setError(err.message || 'Errore nell\'acquisto della lettera');
    } finally {
      setIsProcessingLetter(false);
    }
  }, [gameData, user, isProcessingLetter, updateGameData, updateUserInContext, timer.timeRemaining, timer, isAuthenticatedUser, isGuestUser]);

  const loadRandomSentence = useCallback(async () => {
    try {
      setIsLoading(true);
      setError('');
      timer.stop();
      resetGame();
      
      if (isAuthenticatedUser && user.coins <= 0) {
        setError('❌ Non hai monete sufficienti per giocare!');
        updateGameData({
          currentSentence: null,
          gameOver: true,
          noCoinsError: true
        });
        return;
      }
      
      let sentenceData;
      
      if (user) {
        try {
          try {
            await deleteGame(isGuestUser ? null : user.id, user);
          } catch (deleteError) {
            console.log('Nessuna partita precedente da eliminare');
          }
          
          const randomData = await getRandomSentenceId();
          sentenceData = await getSentenceById(randomData.id);
          
          const gameResponse = await createGame(user.id, sentenceData.id, user);
          updateGameData({ currentGameId: gameResponse.id });
          
          timer.start(GAME_CONFIG.TIMER, user);
        } catch (err) {
          console.error('Errore nel caricamento partita:', err);
          const randomData = await getRandomSentenceId();
          sentenceData = await getSentenceById(randomData.id);
          timer.start(GAME_CONFIG.TIMER, user);
        }
      }

      updateGameData({
        currentSentence: sentenceData,
        gameOver: false,
        isWon: false,
        isAbandoned: false,
        showCorrectPhrase: false,
        guessPhrase: ''
      });
      
    } catch (err) {
      console.error('Errore nel caricamento della frase:', err);
      setError('Errore nel caricamento della frase. Riprova.');
    } finally {
      setIsLoading(false);
    }
  }, [user, timer, resetGame, updateGameData, isAuthenticatedUser, isGuestUser]);

  const handleGuessPhrase = useCallback(async () => {
    if (!gameData.guessPhrase.trim() || gameData.gameOver) {
      setError('Inserisci una frase!');
      return;
    }

    try {
      const userGuess = gameData.guessPhrase.trim().toLowerCase();
      const correctPhrase = gameData.currentSentence.phrase.toLowerCase();

      if (userGuess === correctPhrase) {
        timer.stop();
        updateGameData({
          isWon: true,
          gameOver: true,
          showCorrectPhrase: true
        });

        if (user && user.id && !user.isGuest && typeof user.id === 'number') {
          try {
            const result = await executeGameAction(user.id, 'complete', { completionType: 'guess' }, user);
            if (result.success) {
              updateUserInContext(result.newCoins);
              setError(`🎉 Congratulazioni! Hai indovinato la frase! Bonus: ${result.bonusAmount} monete.`);
            } else {
              setError('🎉 Congratulazioni! Hai indovinato la frase!');
            }
          } catch (err) {
            console.error('Errore nel completare il gioco:', err);
            setError('🎉 Congratulazioni! Hai indovinato la frase!');
          }
        } else {
          setError('🎉 Congratulazioni! Hai indovinato la frase!');
        }
      } else {
        setError('❌ Frase errata. Riprova! (Nessuna penalità)');
        updateGameData({ guessPhrase: '' });
      }
    } catch (err) {
      console.error('Errore nel tentativo di indovinare:', err);
      setError('Errore nel tentativo. Riprova.');
    }
  }, [gameData, timer, user, updateGameData, updateUserInContext]);

  const handleAbandonGame = useCallback(async () => {
    try {
      timer.stop();
      updateGameData({
        gameOver: true,
        showCorrectPhrase: true,
        isAbandoned: true,
        currentGameId: null
      });
      setError('🏃‍♂️ Partita abbandonata senza penalità.');

      if (user && user.id && !user.isGuest && typeof user.id === 'number') {
        await executeGameAction(user.id, 'abandon', {}, user);
      }
    } catch (err) {
      console.error('Errore nell\'abbandono della partita:', err);
      setError('Errore nell\'abbandono. La partita è comunque terminata.');
    }
  }, [timer, user, updateGameData]);

  useEffect(() => {
    if (timer.timeRemaining <= 0 && timer.isActive && !gameData.gameOver) {
      const timeoutId = setTimeout(async () => {
        if (timer.timeRemaining <= 0 && timer.isActive && !gameData.gameOver) {
          if (user) {
            try {
              const gameStatus = await getGameStatus(user?.id, user);
              if (gameStatus?.timer && gameStatus.timer.secondsRemaining > 1) {
                console.log('Server ha tempo rimanente:', gameStatus.timer.secondsRemaining);
                timer.setTimeRemaining(gameStatus.timer.secondsRemaining);
                return; 
              }
            } catch (err) {
              console.log('Errore verifica server per timeout, procedendo:', err.message);
            }
          }
          handleTimeOut();
        }
      }, 500);
      
      return () => clearTimeout(timeoutId);
    }
  }, [timer.timeRemaining, timer.isActive, gameData.gameOver, handleTimeOut, user]);

  useEffect(() => {
  
    const checkWinTimeout = setTimeout(async () => {
      if (gameData.currentSentence && 
          !gameData.gameOver && 
          timer.timeRemaining > 3 && 
          timer.isActive && 
          user) {
        
        const hasWon = await checkServerWinCondition();
        if (hasWon) {
          timer.stop();
          updateGameData({
            isWon: true,
            gameOver: true,
            showCorrectPhrase: true
          });

          const handleGameCompletion = async () => {
            if (user && user.id && !user.isGuest) {
              try {
                const result = await executeGameAction(user.id, 'complete', { completionType: 'letters' }, user);
                if (result.success) {
                  updateUserInContext(result.newCoins);
                  // Ora il completamento con lettere non dà bonus
                  setError(result.bonusAmount > 0 
                    ? `🎉 Hai completato la frase! Bonus: ${result.bonusAmount} monete.`
                    : '🎉 Hai completato la frase!'
                  );
                } else {
                  setError('🎉 Hai completato la frase!');
                }
              } catch (err) {
                console.error('Errore nel completare il gioco:', err);
                setError('🎉 Hai completato la frase!');
              }
            } else {
              setError('🎉 Hai completato la frase!');
            }
          };

          handleGameCompletion();
        }
      }
    }, 100); 

    return () => clearTimeout(checkWinTimeout);
  }, [gameData.revealedLetters, gameData.currentSentence, gameData.gameOver, checkServerWinCondition, timer.timeRemaining, timer.isActive, user, updateGameData, updateUserInContext]);

  useEffect(() => {
    if (user !== undefined && 
        !gameData.currentSentence && 
        !isLoading && 
        !gameData.gameOver &&
        !gameData.noCoinsError &&
        canPlayGame) {
      loadRandomSentence();
    }
  }, [user, gameData.currentSentence, isLoading, gameData.gameOver, gameData.noCoinsError, loadRandomSentence]);

  useEffect(() => {
    if (error) {
      const errorTimer = setTimeout(() => setError(''), GAME_CONFIG.ERROR_DISPLAY_TIME);
      return () => clearTimeout(errorTimer);
    }
  }, [error]);

  useEffect(() => {
    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, []);

  // Stili consolidati
  const styles = {
    container: {
      fontFamily: "'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
      margin: 0,
      minHeight: '100vh',
      background: '#f8f9fa',
      backgroundImage: `
        radial-gradient(circle at 20% 20%, rgba(255,193,7,0.12) 0%, transparent 40%),
        radial-gradient(circle at 80% 80%, rgba(41,182,246,0.12) 0%, transparent 40%),
        radial-gradient(circle at 80% 20%, rgba(102,187,106,0.12) 0%, transparent 40%),
        radial-gradient(circle at 20% 80%, rgba(255,193,7,0.12) 0%, transparent 40%)
      `,
      backgroundSize: '120px 120px',
      padding: '20px',
      position: 'relative'
    },
    gameCard: {
      maxWidth: '900px',
      margin: '0 auto',
      background: 'rgba(255,255,255,0.95)',
      borderRadius: '20px',
      padding: '30px',
      boxShadow: '0 15px 35px rgba(26,54,93,0.15)',
      border: '2px solid rgba(26,54,93,0.1)',
      backdropFilter: 'blur(10px)',
      position: 'relative',
      zIndex: 10,
      minHeight: '600px',
      boxSizing: 'border-box'
    },
    header: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: '30px',
      padding: '20px',
      background: 'rgba(255,255,255,0.6)',
      borderRadius: '15px',
      border: '2px solid rgba(26,54,93,0.1)',
      minHeight: '80px',
      flexWrap: 'wrap',
      gap: '15px'
    },
    letterGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(60px, 1fr))',
      gap: '12px',
      maxWidth: '500px',
      margin: '0 auto'
    }
  };

  if (isLoadingCosts) {
    return (
      <div style={styles.container}>
        <div style={styles.gameCard}>
          <div style={{ textAlign: 'center', padding: '20px' }}>
            ⏳ Caricamento gioco...
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <style>
        {`
          @media (max-width: 1200px) {
            .decorative-logo { display: none !important; }
          }
          @media (max-width: 768px) {
            .decorative-logo { display: none !important; }
          }
        `}
      </style>
      
      <div style={styles.gameCard}>
        {/* Logo Section */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '15px',
          marginBottom: '20px',
          justifyContent: 'center'
        }}>
          <img 
            src={logoImage} 
            alt="Indovina la Frase"
            style={{
              maxWidth: '60px',
              height: 'auto',
              objectFit: 'contain',
              filter: 'drop-shadow(2px 2px 4px rgba(26,54,93,0.2))'
            }}
          />
          <h1 style={{
            fontFamily: "'Fredoka One', cursive",
            margin: 0,
            color: '#1a365d',
            fontSize: '24px',
            letterSpacing: '1px'
          }}>
            Indovina la Frase
          </h1>
        </div>

        {/* Header */}
        <div style={styles.header}>
          <div style={{ flexShrink: 0 }}>
            {isAuthenticatedUser ? (
              <>
                <div style={{ fontSize: '16px', fontWeight: 'bold', color: '#1a365d', marginBottom: '5px' }}>
                  👤 {user.username}
                </div>
                <div style={{ fontSize: '14px', color: '#4a5568' }}>
                  💰 {user.coins} monete disponibili
                </div>
              </>
            ) : isGuestUser ? (
              <>
                <div style={{ fontSize: '16px', fontWeight: 'bold', color: '#1a365d', marginBottom: '5px' }}>
                   🎮 MODALITÀ OSPITE
                </div>
                <div style={{ fontSize: '14px', color: '#FFC107', fontWeight: 'bold' }}>
                  Lettere gratuite
                </div>
              </>
            ) : (
              <>
                <div style={{ fontSize: '16px', fontWeight: 'bold', color: '#dc3545', marginBottom: '5px' }}>
                  ❌ Accesso Richiesto
                </div>
                <div style={{ fontSize: '14px', color: '#6c757d' }}>
                  Effettua il login per giocare
                </div>
              </>
            )}
          </div>
          
          <GameTimer 
            timeRemaining={timer.timeRemaining}
            getTimeColor={getTimeColor}
            formatTime={formattedTime}
          />
          
          {gameData.currentSentence && (
            <GameStats 
              usedLetters={gameData.usedLetters}
              hasFoundVowel={gameData.hasFoundVowel}
            />
          )}
        </div>

        {/* Loading state */}
        {isLoading && !gameData.currentSentence && (
          <div style={{ textAlign: 'center', padding: '20px' }}>
            <div>⏳ Caricamento frase...</div>
          </div>
        )}

        {/* No user state */}
        {!user && (
          <div style={{ 
            textAlign: 'center', 
            padding: '40px',
            background: 'linear-gradient(135deg, rgba(220, 53, 69, 0.1), rgba(255, 193, 7, 0.1))',
            border: '2px solid rgba(220, 53, 69, 0.3)',
            borderRadius: '15px',
            marginBottom: '20px'
          }}>
            <div style={{ fontSize: '24px', marginBottom: '15px' }}>🔐</div>
            <div style={{ fontSize: '18px', fontWeight: 'bold', color: '#dc3545', marginBottom: '10px' }}>
              Accesso Richiesto
            </div>
            <div style={{ fontSize: '14px', color: '#6c757d' }}>
              Effettua il login o accedi come ospite per giocare
            </div>
          </div>
        )}

        {/* Game content */}
        {gameData.currentSentence && user && (
          <div>
            {/* Phrase display */}
            <PhraseDisplay phrase={renderPhrase} />

            {/* Error/Success messages */}
            {error && (
              <div style={{ 
                padding: '10px', 
                marginBottom: '20px', 
                backgroundColor: error.includes('✅') || error.includes('🎉') ? '#d4edda' : '#f8d7da',
                color: error.includes('✅') || error.includes('🎉') ? '#155724' : '#721c24',
                border: `1px solid ${error.includes('✅') || error.includes('🎉') ? '#c3e6cb' : '#f5c6cb'}`,
                borderRadius: '4px',
                textAlign: 'center'
              }}>
                {error}
                {/* Bottone per riprovare se l'utente non ha monete ma ora ne ha */}
                {gameData.noCoinsError && user && user.coins > 0 && (
                  <div style={{ marginTop: '10px' }}>
                    <button 
                      onClick={() => {
                        updateGameData({ noCoinsError: false, gameOver: false });
                        setError('');
                        loadRandomSentence();
                      }}
                      style={{
                        padding: '8px 16px',
                        backgroundColor: '#28a745',
                        color: 'white',
                        border: 'none',
                        borderRadius: '4px',
                        cursor: 'pointer'
                      }}
                    >
                      🎮 Prova ora! 
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Alphabet grid - Mostra solo se l'utente può permettersi le lettere */}
            {gameData.currentSentence && !gameData.gameOver && canPlayGame && canAffordLetters && (
              <div style={{ 
                marginBottom: '25px',
                padding: '25px',
                background: 'rgba(255,255,255,0.6)',
                borderRadius: '20px',
                border: '2px solid rgba(26,54,93,0.1)'
              }}>
                <h4 style={{ 
                  textAlign: 'center', 
                  marginBottom: '20px',
                  color: '#1a365d',
                  fontSize: '18px',
                  fontWeight: 'bold'
                }}>
                  🔤 Seleziona una lettera
                </h4>
                <div style={styles.letterGrid}>
                  {ALPHABET.map(letter => {
                    const isUsed = gameData.usedLetters.has(letter);
                    const isPresent = gameData.presentLetters.has(letter);
                    const isAbsent = gameData.absentLetters.has(letter);
                    const isVowel = VOWELS.has(letter);
                    const canUseVowel = !isVowel || !gameData.hasUsedVowel;
                    
                    return (
                      <LetterButton
                        key={letter}
                        letter={letter}
                        isUsed={isUsed}
                        isPresent={isPresent}
                        isAbsent={isAbsent}
                        isVowel={isVowel}
                        canUseVowel={canUseVowel}
                        cost={letterCosts.get(letter)}
                        isGuestUser={isGuestUser}
                        shouldShowCosts={shouldShowCosts}
                        isProcessingLetter={isProcessingLetter}
                        onLetterClick={buyLetterHandler}
                      />
                    );
                  })}
                </div>
                
                <div style={{ 
                  textAlign: 'center', 
                  marginTop: '15px', 
                  fontSize: '13px', 
                  color: '#4a5568',
                  fontWeight: '500'
                }}>
                  🔵 Consonanti • 🟡 Vocali • 🟢 Presente • 🔴 Assente
                </div>
                
                {/* Avviso costo raddoppiato */}
                {isAuthenticatedUser && (
                  <div style={{ 
                    textAlign: 'center', 
                    marginTop: '8px', 
                    fontSize: '12px', 
                    color: '#856404',
                    fontWeight: '600',
                    background: 'rgba(255, 193, 7, 0.15)',
                    border: '1px solid rgba(255, 193, 7, 0.3)',
                    borderRadius: '6px',
                    padding: '8px 12px',
                    maxWidth: '400px',
                    margin: '8px auto 0'
                  }}>
                    ⚠️ Se la lettera non è presente nella frase, il costo sarà raddoppiato!
                  </div>
                )}
              </div>
            )}

            {/* Avviso monete finite - Ora più informativo */}
            {isAuthenticatedUser && user.coins <= 0 && !gameData.gameOver && (
              <div style={{ 
                textAlign: 'center',
                padding: '20px',
                background: 'linear-gradient(135deg, #fff3cd 0%, #ffeaa7 100%)',
                border: '2px solid #d4a017',
                borderRadius: '12px',
                marginBottom: '25px',
                fontSize: '16px',
                color: '#856404',
                boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
              }}>
                <div style={{ fontSize: '24px', marginBottom: '8px' }}>💸</div>
                <div style={{ fontWeight: 'bold', marginBottom: '8px' }}>
                  Monete esaurite!
                </div>
                <div style={{ fontSize: '14px', opacity: 0.9 }}>
                  Non puoi più comprare lettere. Cerca di indovinare la frase completa qui sotto!
                </div>
              </div>
            )}

            {/* Guess entire phrase section */}
            {!gameData.gameOver && (
              <div style={{ 
                marginBottom: '20px',
                padding: '15px',
                backgroundColor: '#e7f3ff',
                borderRadius: '8px',
                border: '1px solid #b8daff'
              }}>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                  <input
                    type="text"
                    value={gameData.guessPhrase}
                    onChange={(e) => updateGameData({ guessPhrase: e.target.value })}
                    placeholder={canAffordLetters ? "💡 Indovina la frase completa (+100 monete)" : "🎯 La tua unica possibilità! Indovina la frase completa (+100 monete)"}
                    style={{
                      flex: 1,
                      padding: '12px',
                      border: canAffordLetters ? '1px solid #b8daff' : '2px solid #ff6b35',
                      borderRadius: '6px',
                      fontSize: '14px',
                      backgroundColor: canAffordLetters ? '#fff' : '#fff5f5',
                      color: '#333'
                    }}
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleGuessPhrase();
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleGuessPhrase}
                    disabled={isLoading}
                    style={{
                      padding: '12px 18px',
                      backgroundColor: '#28a745',
                      color: 'white',
                      border: 'none',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      fontWeight: 'bold',
                      fontSize: '14px'
                    }}
                  >
                    ✓
                  </button>
                </div>
              </div>
            )}

            {/* Control buttons */}
            <div style={{ 
              display: 'flex', 
              gap: '15px', 
              justifyContent: 'center',
              flexWrap: 'wrap',
              marginTop: '20px'
            }}>
              {(gameData.gameOver || !gameData.currentSentence) && canAffordLetters && (
                <button
                  type="button"
                  onClick={loadRandomSentence}
                  disabled={isLoading}
                  style={{
                    padding: '15px 30px',
                    background: 'linear-gradient(135deg, #29B6F6, #1976D2)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '12px',
                    cursor: 'pointer',
                    fontWeight: 'bold',
                    fontSize: '16px',
                    boxShadow: '0 6px 15px rgba(41, 182, 246, 0.3)',
                    transition: 'all 0.2s ease',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px'
                  }}
                  onMouseOver={(e) => {
                    e.target.style.transform = 'translateY(-2px)';
                    e.target.style.boxShadow = '0 8px 20px rgba(41, 182, 246, 0.4)';
                  }}
                  onMouseOut={(e) => {
                    e.target.style.transform = 'translateY(0)';
                    e.target.style.boxShadow = '0 6px 15px rgba(41, 182, 246, 0.3)';
                  }}
                >
                  🎮 {gameData.currentSentence ? 'Nuova Partita' : 'Inizia Partita'}
                </button>
              )}

              {!gameData.gameOver && (
                <button
                  type="button"
                  onClick={handleAbandonGame}
                  disabled={isLoading}
                  style={{
                    padding: '15px 30px',
                    background: 'linear-gradient(135deg, #FF6B6B, #dc3545)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '12px',
                    cursor: 'pointer',
                    fontWeight: 'bold',
                    fontSize: '16px',
                    boxShadow: '0 6px 15px rgba(255, 107, 107, 0.3)',
                    transition: 'all 0.2s ease',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px'
                  }}
                  onMouseOver={(e) => {
                    e.target.style.transform = 'translateY(-2px)';
                    e.target.style.boxShadow = '0 8px 20px rgba(255, 107, 107, 0.4)';
                  }}
                  onMouseOut={(e) => {
                    e.target.style.transform = 'translateY(0)';
                    e.target.style.boxShadow = '0 6px 15px rgba(255, 107, 107, 0.3)';
                  }}
                >
                  🏃‍♂️ Abbandona
                </button>
              )}

              <button
                onClick={() => navigate('/dashboard')}
                style={{
                  padding: '15px 30px',
                  background: 'linear-gradient(135deg, #6c757d, #495057)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '12px',
                  cursor: 'pointer',
                  fontWeight: 'bold',
                  fontSize: '16px',
                  boxShadow: '0 6px 15px rgba(108, 117, 125, 0.3)',
                  transition: 'all 0.2s ease',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px'
                }}
                onMouseOver={(e) => {
                  e.target.style.transform = 'translateY(-2px)';
                  e.target.style.boxShadow = '0 8px 20px rgba(108, 117, 125, 0.4)';
                }}
                onMouseOut={(e) => {
                  e.target.style.transform = 'translateY(0)';
                  e.target.style.boxShadow = '0 6px 15px rgba(108, 117, 125, 0.3)';
                }}
              >
                🏠 Dashboard
              </button>
            </div>

            {/* Info ospite */}
            {isGuestUser && (
              <div style={{ 
                marginTop: '25px',
                padding: '15px',
                background: 'linear-gradient(135deg, rgba(255, 193, 7, 0.1), rgba(255, 152, 0, 0.1))',
                border: '2px solid rgba(255, 193, 7, 0.3)',
                borderRadius: '15px',
                textAlign: 'center',
                fontSize: '14px',
                color: '#1a365d'
              }}>
                <div style={{ fontWeight: 'bold', marginBottom: '8px' }}>
                   Modalità Ospite
                </div>
                <div>
                  Lettere gratuite • Timer attivo
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default GamePage;
