import React, { useEffect, useMemo, useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getUserStats } from '../services/api';
import logoImage from '../assets/images/Logo.png';
import lampadinaImage from '../assets/images/lampadina.png';

// Componente per le immagini decorative
const DecorativeImage = ({ src, alt, style, className }) => (
  <img 
    src={src} 
    alt={alt}
    className={className}
    style={{
      pointerEvents: 'none',
      zIndex: 1,
      ...style
    }}
    loading="lazy"
  />
);

// Componente per le statistiche
const StatBox = ({ icon, value, label, hoverColor }) => {
  const handleMouseEnter = useCallback((e) => {
    e.target.style.transform = 'translateY(-5px)';
    e.target.style.boxShadow = `0 8px 25px ${hoverColor}`;
    e.target.style.borderColor = hoverColor.replace('0.3', '0.4');
  }, [hoverColor]);

  const handleMouseLeave = useCallback((e) => {
    e.target.style.transform = 'translateY(0)';
    e.target.style.boxShadow = '0 4px 15px rgba(26,54,93,0.1)';
    e.target.style.borderColor = 'rgba(26,54,93,0.1)';
  }, []);

  return (
    <div 
      style={styles.statBox}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <div style={styles.statNumber}>{icon} {value}</div>
      <div style={styles.statLabel}>{label}</div>
    </div>
  );
};

// Configurazione delle immagini decorative
const decorativeImages = [
  // Loghi decorativi di sfondo - posizioni fisse
  { src: logoImage, position: 'fixed', top: '100px', left: '80px', size: '70px', opacity: 0.15, rotation: '15deg', grayscale: '50%' },
  { src: logoImage, position: 'fixed', top: '140px', right: '90px', size: '80px', opacity: 0.22, rotation: '-25deg', grayscale: '40%' },
  { src: logoImage, position: 'fixed', top: '300px', left: '50px', size: '65px', opacity: 0.12, rotation: '-25deg', grayscale: '60%' },
  { src: logoImage, position: 'fixed', top: '300px', left: '50px', size: '60px', opacity: 0.10, rotation: '70deg', grayscale: '70%' },
  { src: logoImage, position: 'fixed', top: '280px', right: '60px', size: '65px', opacity: 0.13, rotation: '-45deg', grayscale: '55%' },
  { src: logoImage, position: 'fixed', bottom: '120px', left: '90px', size: '75px', opacity: 0.18, rotation: '45deg', grayscale: '40%' },
  { src: logoImage, position: 'fixed', bottom: '160px', right: '80px', size: '68px', opacity: 0.14, rotation: '-15deg', grayscale: '65%' },
  { src: logoImage, position: 'fixed', bottom: '220px', left: '120px', size: '70px', opacity: 0.16, rotation: '30deg', grayscale: '50%' },
  
  // Loghi all'interno della card
  { src: logoImage, position: 'absolute', top: '42%', right: '10%', size: '75px', opacity: 0.23, rotation: '-45deg', grayscale: '35%' },
  { src: logoImage, position: 'absolute', bottom: '18%', left: '14%', size: '90px', opacity: 0.28, rotation: '45deg', grayscale: '20%' },
  { src: logoImage, position: 'absolute', bottom: '22%', right: '13%', size: '83px', opacity: 0.24, rotation: '-15deg', grayscale: '50%' },
  { src: logoImage, position: 'absolute', top: '10%', left: '50%', size: '73px', opacity: 0.21, rotation: '-35deg', grayscale: '45%', transform: 'translateX(-50%)' },
  { src: logoImage, position: 'absolute', bottom: '12%', left: '50%', size: '77px', opacity: 0.26, rotation: '25deg', grayscale: '40%', transform: 'translateX(-50%)' },
  
  // Lampadine decorative
  { src: lampadinaImage, position: 'absolute', top: '25%', left: '20%', size: '45px', opacity: 0.3, rotation: '20deg', filter: 'sepia(30%) hue-rotate(45deg)' },
  { src: lampadinaImage, position: 'absolute', top: '35%', right: '18%', size: '40px', opacity: 0.25, rotation: '-30deg', filter: 'sepia(20%) hue-rotate(120deg)' },
  { src: lampadinaImage, position: 'absolute', bottom: '40%', right: '25%', size: '42px', opacity: 0.32, rotation: '-20deg', filter: 'sepia(35%) hue-rotate(300deg)' },
  { src: lampadinaImage, position: 'absolute', top: '55%', left: '25%', size: '35px', opacity: 0.22, rotation: '60deg', filter: 'sepia(40%) hue-rotate(180deg)' }
];

// CSS per media queries (estratto dal componente)
const mediaQueryCSS = `
  @media (max-width: 1200px) {
    .dashboard-decorative {
      display: none !important;
    }
  }
  @media (max-height: 800px) {
    .dashboard-decorative {
      opacity: 0.1 !important;
    }
  }
  @media (max-width: 768px) {
    .dashboard-decorative {
      display: none !important;
    }
  }
  .dashboard-content {
    position: relative;
    z-index: 100;
  }
`;

const UserDashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  
  // State per statistiche dal server
  const [serverStats, setServerStats] = useState(null);
  const [isLoadingStats, setIsLoadingStats] = useState(false);
  const [statsError, setStatsError] = useState(null);

  // Memoizza i valori delle statistiche (server-side per utenti autenticati, context per ospiti)
  const userStats = useMemo(() => {
    if (user?.isGuest) {
      // Ospiti: usa dati del context (sempre aggiornati dal GamePage)
      return {
        coins: user?.coins || 100,
        games: 0 // Ospiti non hanno contatore partite persistente
      };
    } else {
      // Utenti autenticati: preferisci dati dal server se disponibili
      return {
        coins: serverStats?.coins ?? user?.coins ?? 0,
        games: serverStats?.games ?? user?.games ?? 0
      };
    }
  }, [user, serverStats]);

  // Handlers memoizzati per evitare re-render inutili
  const handleStartGame = useCallback(() => {
    navigate('/game');
  }, [navigate]);

  const handleLogout = useCallback(async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error('Errore durante il logout:', error);
    }
  }, [logout, navigate]);

  // Fetch statistiche dal server per utenti autenticati
  const fetchUserStats = useCallback(async () => {
    if (!user || user.isGuest) return;
    
    try {
      setIsLoadingStats(true);
      setStatsError(null);
      const stats = await getUserStats();
      setServerStats(stats);
    } catch (error) {
      console.error('Errore nel caricamento statistiche:', error);
      setStatsError(error.message);
    } finally {
      setIsLoadingStats(false);
    }
  }, [user]);

  // Effect per caricare statistiche al mount e quando user cambia
  useEffect(() => {
    if (user && !user.isGuest) {
      fetchUserStats();
    }
  }, [fetchUserStats]);

  const handleButtonHover = useCallback((e, isHover, shadowColor) => {
    if (isHover) {
      e.target.style.transform = 'translateY(-3px)';
      e.target.style.boxShadow = shadowColor;
    } else {
      e.target.style.transform = 'translateY(0)';
      e.target.style.boxShadow = e.target.dataset.originalShadow;
    }
  }, []);

  // Redirect se non autenticato
  useEffect(() => {
    if (!user) {
      navigate('/login');
    }
  }, [user, navigate]);

  // Early return se user non presente
  if (!user) return null;

  return (
    <div style={styles.container}>
      <style>{mediaQueryCSS}</style>
      
      {/* Immagini decorative - mappate da configurazione */}
      {decorativeImages.map((img, index) => {
        const isFixed = img.position === 'fixed';
        const className = isFixed ? 'dashboard-decorative' : '';
        
        const imageStyle = {
          position: img.position,
          top: img.top,
          bottom: img.bottom,
          left: img.left,
          right: img.right,
          width: img.size,
          height: img.size,
          opacity: img.opacity,
          transform: `${img.transform || ''} rotate(${img.rotation})`.trim(),
          filter: img.filter || `grayscale(${img.grayscale})`
        };

        return (
          <DecorativeImage
            key={`decorative-${index}`}
            src={img.src}
            alt=""
            className={className}
            style={imageStyle}
          />
        );
      })}

      <div style={styles.card} className="dashboard-content">
        {/* Saluto utente */}
        <h1 style={styles.username}>
          Benvenuto, {user.username}!
        </h1>

        {/* Container statistiche - nascosto per ospiti */}
        {!user.isGuest && (
          <div style={styles.statsContainer}>
            <StatBox
              icon="💰"
              value={isLoadingStats ? "..." : userStats.coins}
              label="Monete"
              hoverColor="rgba(255, 193, 7, 0.3)"
            />
            <StatBox
              icon="🎮"
              value={isLoadingStats ? "..." : userStats.games}
              label="Partite Giocate"
              hoverColor="rgba(41, 182, 246, 0.3)"
            />
          </div>
        )}

        {/* Messaggio e pulsante logout quando l'utente non ha più monete */}
        {!user.isGuest && !isLoadingStats && userStats.coins === 0 && (
          <div style={{
            background: 'linear-gradient(135deg, rgba(220, 53, 69, 0.1), rgba(220, 53, 69, 0.05))',
            border: '2px solid rgba(220, 53, 69, 0.3)',
            borderRadius: '12px',
            padding: '20px',
            marginBottom: '20px',
            textAlign: 'center',
            boxShadow: '0 4px 15px rgba(220, 53, 69, 0.1)'
          }}>
            <div style={{
              fontSize: '18px',
              fontWeight: 'bold',
              color: '#721c24',
              marginBottom: '10px'
            }}>
              💸 Monete Esaurite!
            </div>
            <div style={{
              fontSize: '14px',
              color: '#856404',
              marginBottom: '15px',
              lineHeight: '1.4'
            }}>
              Non hai più monete per giocare. Puoi disconnetterti e tornare più tardi, 
              oppure contattare l'amministratore per ricaricare il tuo account.
            </div>
            <button
              onClick={handleLogout}
              style={{
                ...styles.logoutBtn,
                background: '#dc3545',
                fontSize: '16px',
                fontWeight: 'bold',
                padding: '12px 24px',
                margin: '0 auto',
                display: 'block'
              }}
              data-original-shadow="0 6px 15px rgba(220, 53, 69, 0.3)"
              onMouseEnter={(e) => handleButtonHover(e, true, '0 8px 20px rgba(220, 53, 69, 0.4)')}
              onMouseLeave={(e) => handleButtonHover(e, false)}
              type="button"
              aria-label="Disconnetti dall'account - Nessuna moneta disponibile"
            >
              🚪 Disconnetti
            </button>
          </div>
        )}

        {/* Messaggio di errore statistiche (se presente) */}
        {statsError && !user?.isGuest && (
          <div style={{
            background: 'rgba(255, 193, 7, 0.1)',
            border: '1px solid rgba(255, 193, 7, 0.3)',
            borderRadius: '8px',
            padding: '10px',
            marginBottom: '20px',
            fontSize: '14px',
            color: '#856404',
            textAlign: 'center'
          }}>
            ⚠️ Statistiche non aggiornate: {statsError}
          </div>
        )}

        {/* Pulsante principale */}
        <button 
          onClick={handleStartGame}
          disabled={!user.isGuest && !isLoadingStats && userStats.coins === 0}
          style={{
            ...styles.startBtn,
            ...((!user.isGuest && !isLoadingStats && userStats.coins === 0) ? {
              background: '#6c757d',
              cursor: 'not-allowed',
              opacity: 0.6,
              transform: 'none'
            } : {})
          }}
          data-original-shadow="0 10px 25px rgba(41, 182, 246, 0.3)"
          onMouseEnter={(e) => {
            if (!(!user.isGuest && !isLoadingStats && userStats.coins === 0)) {
              handleButtonHover(e, true, '0 15px 35px rgba(41, 182, 246, 0.4)');
            }
          }}
          onMouseLeave={(e) => {
            if (!(!user.isGuest && !isLoadingStats && userStats.coins === 0)) {
              handleButtonHover(e, false);
            }
          }}
          type="button"
          aria-label="Inizia una nuova partita"
        >
          {(!user.isGuest && !isLoadingStats && userStats.coins === 0) ? 
            '💸 Nessuna Moneta' : 
            'Inizia Partita'
          }
        </button>

        {/* Logout normale - nascosto se l'utente non ha monete */}
        {(user.isGuest || isLoadingStats || userStats.coins > 0) && (
          <button
            onClick={handleLogout}
            style={styles.logoutBtn}
            data-original-shadow="0 6px 15px rgba(220, 53, 69, 0.3)"
            onMouseEnter={(e) => handleButtonHover(e, true, '0 8px 20px rgba(220, 53, 69, 0.4)')}
            onMouseLeave={(e) => handleButtonHover(e, false)}
            type="button"
            aria-label="Disconnetti dall'account"
          >
            Logout
          </button>
        )}
      </div>
    </div>
  );
};

// Stili - separati per migliore leggibilità
const styles = {
  container: {
    fontFamily: "'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
    margin: 0,
    height: '100vh',
    background: '#f8f9fa',
    backgroundImage: `
      radial-gradient(circle at 20% 20%, rgba(255,193,7,0.15) 0%, transparent 40%),
      radial-gradient(circle at 80% 80%, rgba(41,182,246,0.15) 0%, transparent 40%),
      radial-gradient(circle at 80% 20%, rgba(102,187,106,0.15) 0%, transparent 40%),
      radial-gradient(circle at 20% 80%, rgba(255,193,7,0.15) 0%, transparent 40%)
    `,
    backgroundSize: '120px 120px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '20px',
    minHeight: '100vh',
    position: 'relative'
  },
  card: {
    width: '100%',
    maxWidth: '600px',
    background: 'rgba(255,255,255,0.95)',
    borderRadius: '20px',
    padding: '40px 35px',
    boxShadow: '0 15px 35px rgba(26,54,93,0.15)',
    border: '2px solid rgba(26,54,93,0.1)',
    textAlign: 'center',
    backdropFilter: 'blur(10px)',
    position: 'relative'
  },
  username: {
    fontFamily: "'Fredoka One', cursive",
    margin: '0 0 30px 0',
    color: '#1a365d',
    fontSize: '32px',
    letterSpacing: '1px',
    textShadow: '1px 1px 0 rgba(255,255,255,0.8)'
  },
  statsContainer: {
    display: 'flex',
    gap: '20px',
    marginBottom: '40px',
    justifyContent: 'center',
    flexWrap: 'wrap'
  },
  statBox: {
    flex: '1',
    minWidth: '140px',
    maxWidth: '180px',
    padding: '20px',
    background: 'rgba(255,255,255,0.8)',
    borderRadius: '15px',
    border: '2px solid rgba(26,54,93,0.1)',
    textAlign: 'center',
    boxShadow: '0 4px 15px rgba(26,54,93,0.1)',
    transition: 'all 0.3s ease',
    cursor: 'default'
  },
  statNumber: {
    fontSize: '32px',
    fontWeight: 'bold',
    color: '#1a365d',
    marginBottom: '8px'
  },
  statLabel: {
    fontSize: '14px',
    color: '#4a5568',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: '0.5px'
  },
  startBtn: {
    width: '100%',
    maxWidth: '350px',
    padding: '25px',
    background: 'linear-gradient(135deg, #29B6F6, #1976D2)',
    color: 'white',
    border: 'none',
    borderRadius: '15px',
    cursor: 'pointer',
    fontSize: '20px',
    fontWeight: 'bold',
    boxShadow: '0 10px 25px rgba(41, 182, 246, 0.3)',
    transition: 'all 0.3s ease',
    textTransform: 'uppercase',
    letterSpacing: '1px',
    marginBottom: '30px'
  },
  logoutBtn: {
    padding: '15px 30px',
    background: 'linear-gradient(135deg, #dc3545, #c82333)',
    color: 'white',
    border: 'none',
    borderRadius: '12px',
    cursor: 'pointer',
    fontSize: '16px',
    fontWeight: 'bold',
    boxShadow: '0 6px 15px rgba(220, 53, 69, 0.3)',
    transition: 'all 0.2s ease',
    width: '100%',
    maxWidth: '350px',
    marginTop: '20px',
    display: 'block',
    marginLeft: 'auto',
    marginRight: 'auto'
  }
};

export default UserDashboard;