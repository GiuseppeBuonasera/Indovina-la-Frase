import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import logoImage from '../assets/images/Logo.png';

// Componente per decorazioni emoji
const EmojiDecoration = ({ emoji, style, className = "auth-decorative" }) => (
  <div 
    className={className}
    style={{
      position: 'fixed',
      pointerEvents: 'none',
      zIndex: 1,
      fontSize: '40px',
      ...style
    }}
  >
    {emoji}
  </div>
);

// Componente per i pulsanti con hover effect
const AnimatedButton = ({ 
  onClick, 
  style, 
  children, 
  disabled = false, 
  type = "button",
  onMouseEnter,
  onMouseLeave,
  ...props 
}) => {
  const handleMouseEnter = useCallback((e) => {
    if (!disabled && onMouseEnter) {
      onMouseEnter(e);
    }
  }, [disabled, onMouseEnter]);

  const handleMouseLeave = useCallback((e) => {
    if (!disabled && onMouseLeave) {
      onMouseLeave(e);
    }
  }, [disabled, onMouseLeave]);

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      style={{
        ...style,
        opacity: disabled ? 0.7 : 1,
        cursor: disabled ? 'not-allowed' : 'pointer'
      }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      {...props}
    >
      {children}
    </button>
  );
};

// Componente per i messaggi di errore/successo
const StatusMessage = ({ message, type }) => {
  const messageStyles = useMemo(() => ({
    error: {
      backgroundColor: '#f8d7da',
      color: '#721c24',
      border: '1px solid #f5c6cb'
    },
    success: {
      backgroundColor: '#d4edda',
      color: '#155724',
      border: '1px solid #c3e6cb'
    }
  }), []);

  if (!message) return null;

  return (
    <div style={{
      ...styles.message,
      ...messageStyles[type]
    }}>
      {type === 'error' ? '⚠️' : '✅'} {message}
    </div>
  );
};

// Configurazione decorazioni
const decorativeElements = {
  main: [
    { emoji: '💡', top: '80px', left: '190px', color: '#FFC107' },
    { emoji: '🕹️', top: '120px', right: '170px', color: '#FF6B6B', fontSize: '35px' },
    { emoji: '🕵️‍♂️', bottom: '120px', left: '220px', color: '#66BB6A', fontSize: '45px' },
    { emoji: '🎮', bottom: '80px', right: '280px', color: '#29B6F6', fontSize: '50px' }
  ],
  background: [
    { emoji: '❓', top: '100px', right: '500px', fontSize: '32px', opacity: 0.25, rotation: '-15deg' },
    { emoji: '🔍', top: '300px', left: '250px', fontSize: '28px', opacity: 0.3, rotation: '25deg' },
    { emoji: '❓', bottom: '300px', left: '150px', fontSize: '30px', opacity: 0.28, rotation: '45deg' },
    { emoji: '🔍', bottom: '350px', right: '80px', fontSize: '35px', opacity: 0.32, rotation: '-30deg' },
    { emoji: '🎲', bottom: '60px', left: '1100px', fontSize: '26px', opacity: 0.26, rotation: '60deg' },
    { emoji: '🎲', top: '50px', left: '800px', fontSize: '26px', opacity: 0.26, rotation: '-60deg' },
    { emoji: '🔍', bottom: '100px', left: '720px', fontSize: '33px', opacity: 0.3, rotation: '-45deg' }
  ],
  loginForm: [
    { emoji: '❓', top: '300px', right: '500px', fontSize: '32px', opacity: 0.25, rotation: '-15deg' },
    { emoji: '🔍', top: '300px', left: '250px', fontSize: '28px', opacity: 0.3, rotation: '25deg' },
    { emoji: '❓', bottom: '300px', left: '450px', fontSize: '30px', opacity: 0.28, rotation: '45deg' },
    { emoji: '🔍', bottom: '350px', right: '300px', fontSize: '35px', opacity: 0.32, rotation: '-30deg' },
    { emoji: '🎲', bottom: '60px', left: '1100px', fontSize: '26px', opacity: 0.26, rotation: '60deg' },
    
  ]
};

// CSS per media queries - estratto come costante
const MEDIA_QUERY_CSS = `
  @media (max-width: 1200px) {
    .auth-decorative {
      display: none !important;
    }
  }
  @media (max-height: 800px) {
    .auth-decorative {
      opacity: 0.1 !important;
    }
  }
  @media (max-width: 768px) {
    .auth-decorative {
      display: none !important;
    }
  }
  .auth-content {
    position: relative;
    z-index: 100;
  }
  @keyframes float {
    0%, 100% { transform: translateY(0px) rotate(-2deg); }
    50% { transform: translateY(-10px) rotate(-2deg); }
  }
  @media(max-width: 768px) {
    .container { flex-direction: column !important; gap: 30px !important; }
    .hero-logo { display: none !important; }
    .options { flex-direction: column !important; }
    .option { min-width: auto !important; }
  }
`;

const AuthForm = () => {
  const [showLoginForm, setShowLoginForm] = useState(false);
  const [formData, setFormData] = useState({
    username: '',
    password: ''
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  
  const { login, loginAsGuest, user } = useAuth();
  const navigate = useNavigate();

  // Validazione form memoizzata
  const validateForm = useCallback((username, password) => {
    if (!username.trim() || !password.trim()) {
      return 'Username e password sono obbligatori';
    }
    if (username.trim().length < 3) {
      return 'Username deve essere di almeno 3 caratteri';
    }
    if (password.length < 6) {
      return 'Password deve essere di almeno 6 caratteri';
    }
    return null;
  }, []);

  // Handler ottimizzati
  const handleSubmit = useCallback(async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    const validationError = validateForm(formData.username, formData.password);
    if (validationError) {
      setError(validationError);
      setLoading(false);
      return;
    }

    try {
      const result = await login(formData.username.trim(), formData.password);
      if (result.success) {
        setSuccess('Login effettuato con successo!');
        navigate('/dashboard');
      } else {
        setError(result.error || 'Credenziali non valide');
      }
    } catch (err) {
      console.error('Auth error:', err);
      setError('Errore di connessione al server. Riprova.');
    } finally {
      setLoading(false);
    }
  }, [formData, login, navigate, validateForm]);

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Pulisci errori quando l'utente inizia a digitare
    if (error) setError('');
    if (success) setSuccess('');
  }, [error, success]);

  const handleGuestLogin = useCallback(() => {
    setError('');
    setSuccess('');
    const result = loginAsGuest();
    if (result.success) {
      setSuccess('Accesso come ospite effettuato!');
      navigate('/dashboard');
    }
  }, [loginAsGuest, navigate]);

  const handleShowLogin = useCallback(() => setShowLoginForm(true), []);
  const handleBackToMain = useCallback(() => setShowLoginForm(false), []);

  // Handlers per hover effects memoizzati
  const createHoverHandlers = useCallback((hoverTransform, hoverShadow, hoverBorder) => ({
    onMouseEnter: (e) => {
      if (hoverTransform) e.target.style.transform = hoverTransform;
      if (hoverShadow) e.target.style.boxShadow = hoverShadow;
      if (hoverBorder) e.target.style.borderColor = hoverBorder;
    },
    onMouseLeave: (e) => {
      e.target.style.transform = 'translateY(0)';
      e.target.style.boxShadow = hoverShadow ? 'none' : '0 8px 20px rgba(0,0,0,0.15)';
      e.target.style.borderColor = hoverBorder ? 'transparent' : '';
    }
  }), []);

  const optionHoverHandlers = useMemo(() => ({
    login: createHoverHandlers(
      'translateY(-3px)', 
      '0 10px 25px rgba(41,182,246,0.15)', 
      '#29B6F6'
    ),
    guest: createHoverHandlers(
      'translateY(-3px)', 
      '0 10px 25px rgba(255,193,7,0.15)', 
      '#FFC107'
    )
  }), [createHoverHandlers]);

  const buttonHoverHandlers = useMemo(() => ({
    login: createHoverHandlers('translateY(-2px)', '0 12px 30px rgba(0,0,0,0.2)'),
    guest: createHoverHandlers('translateY(-2px)', '0 12px 30px rgba(0,0,0,0.2)')
  }), [createHoverHandlers]);

  // Redirect se già autenticato
  useEffect(() => {
    if (user) {
      navigate('/dashboard');
    }
  }, [user, navigate]);

  // Renderizza decorazioni
  const renderDecorations = useCallback((decorations) => (
    decorations.map((decoration, index) => (
      <EmojiDecoration
        key={`decoration-${index}`}
        emoji={decoration.emoji}
        style={{
          top: decoration.top,
          bottom: decoration.bottom,
          left: decoration.left,
          right: decoration.right,
          fontSize: decoration.fontSize || '40px',
          color: decoration.color,
          opacity: decoration.opacity,
          transform: decoration.rotation ? `rotate(${decoration.rotation})` : undefined
        }}
      />
    ))
  ), []);

  // Componente Logo con fallback
  const LogoComponent = useMemo(() => (
    <img 
      src={logoImage} 
      alt="Indovina la Frase - Logo"
      style={{
        maxWidth: '200px',
        maxHeight: '200px',
        width: '100%',
        height: 'auto',
        objectFit: 'contain',
        filter: 'drop-shadow(4px 4px 8px rgba(26,54,93,0.3))'
      }}
      onError={(e) => {
        e.target.style.display = 'none';
        e.target.parentElement.innerHTML = `
          <div style="font-size: 140px; font-weight: 900; font-family: 'Fredoka One', cursive; color: #29B6F6; text-shadow: 4px 4px 0 #1a365d; line-height: 1; margin-bottom: 10px;">?</div>
          <div style="display: flex; gap: 15px; font-size: 30px;">
            <span>💡</span><span>🕵️‍♂️</span><span>🕹️</span>
          </div>
        `;
      }}
      loading="lazy"
    />
  ), []);

  // Render form di login
  if (showLoginForm) {
    return (
      <div style={styles.fullscreenContainer}>
        <style>{MEDIA_QUERY_CSS}</style>
        
        {renderDecorations(decorativeElements.main)}
        {renderDecorations(decorativeElements.loginForm)}

        <div style={styles.container} className="auth-content">
          <div style={styles.formContainer}>
            {/* Logo nel form di login */}
            <div style={{ textAlign: 'center', marginBottom: '20px' }}>
              <img 
                src={logoImage} 
                alt="Indovina la Frase"
                style={styles.formLogo}
                loading="lazy"
              />
            </div>
            
            <h2 style={styles.cardTitle}>Login</h2>
            
            <AnimatedButton
              onClick={handleBackToMain}
              style={{...styles.btn, ...styles.backBtn, marginBottom: '20px'}}
              {...buttonHoverHandlers.login}
            >
              ← Torna Indietro
            </AnimatedButton>

            <form onSubmit={handleSubmit}>
              <div style={styles.formGroup}>
                <label style={styles.label}>Username:</label>
                <input
                  type="text"
                  name="username"
                  value={formData.username}
                  onChange={handleChange}
                  required
                  minLength="3"
                  style={styles.input}
                  placeholder="Inserisci username (min 3 caratteri)"
                  autoComplete="username"
                />
              </div>

              <div style={styles.formGroup}>
                <label style={styles.label}>Password:</label>
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  minLength="6"
                  style={styles.input}
                  placeholder="Inserisci password (min 6 caratteri)"
                  autoComplete="current-password"
                />
              </div>

              <StatusMessage message={error} type="error" />
              <StatusMessage message={success} type="success" />

              <AnimatedButton
                type="submit"
                disabled={loading}
                style={{
                  ...styles.btn,
                  ...styles.btnLogin,
                  width: '100%',
                  marginBottom: '15px'
                }}
                {...buttonHoverHandlers.login}
              >
                {loading ? '⏳ Caricamento...' : '🔑 Accedi'}
              </AnimatedButton>

              <div style={styles.divider}>oppure</div>

              <AnimatedButton
                onClick={handleGuestLogin}
                disabled={loading}
                style={{
                  ...styles.btn,
                  ...styles.btnGuest,
                  width: '100%'
                }}
                {...buttonHoverHandlers.guest}
              >
                🎭 Entra come Ospite
              </AnimatedButton>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // Render schermata principale
  return (
    <div style={styles.fullscreenContainer}>
      <style>{MEDIA_QUERY_CSS}</style>
      
      {renderDecorations(decorativeElements.main)}
      {renderDecorations(decorativeElements.background)}

      <div style={styles.container} className="auth-content">
        <div style={styles.heroLogo}>
          {LogoComponent}
        </div>

        <div style={styles.card}>
          <h1 style={styles.cardTitle}>Scegli come giocare 🤔</h1>
          <p style={styles.lead}>
            Effettua il login per giocare con tutte le funzioni e salvare il punteggio, 
            oppure gioca come ospite con lettere gratuite ma senza salvataggio. 
          </p>

          <div style={styles.options}>
            <div style={styles.option} {...optionHoverHandlers.login}>
              <div style={styles.optionDesc}>
                🔍 Login per giocare con timer, monete e salvare i tuoi progressi nel tempo.
              </div>
              <AnimatedButton 
                style={{...styles.btn, ...styles.btnLogin}}
                onClick={handleShowLogin}
                {...buttonHoverHandlers.login}
              >
                Login
              </AnimatedButton>
            </div>

            <div style={styles.option} {...optionHoverHandlers.guest}>
              <div style={styles.optionDesc}>
                🕵️‍♂️ Gioca come ospite: lettere gratuite, timer attivo, punteggi non salvati.
              </div>
              <AnimatedButton 
                style={{...styles.btn, ...styles.btnGuest}}
                onClick={handleGuestLogin}
                {...buttonHoverHandlers.guest}
              >
                Gioca come Ospite
              </AnimatedButton>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Stili estratti e ottimizzati
const styles = {
  fullscreenContainer: {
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
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100vw',
    zIndex: 1000
  },
  container: {
    width: '100%',
    maxWidth: '1200px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '50px',
    position: 'relative'
  },
  heroLogo: {
    width: '300px',
    height: '300px',
    background: '#FFC107',
    border: '6px solid #1a365d',
    borderRadius: '25px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 20px 40px rgba(26,54,93,0.2)',
    position: 'relative',
    transform: 'rotate(-2deg)',
    animation: 'float 6s ease-in-out infinite'
  },
  card: {
    width: '100%',
    maxWidth: '580px',
    background: 'rgba(255,255,255,0.95)',
    borderRadius: '20px',
    padding: '40px 35px',
    boxShadow: '0 15px 35px rgba(26,54,93,0.15)',
    border: '2px solid rgba(26,54,93,0.1)',
    textAlign: 'center',
    backdropFilter: 'blur(10px)',
    position: 'relative'
  },
  cardTitle: {
    fontFamily: "'Fredoka One', cursive",
    margin: '0 0 15px 0',
    color: '#1a365d',
    fontSize: '28px',
    letterSpacing: '1px',
    textShadow: '1px 1px 0 rgba(255,255,255,0.8)'
  },
  lead: {
    margin: '0 0 30px 0',
    color: '#4a5568',
    fontSize: '16px',
    lineHeight: '1.6',
    fontWeight: '400'
  },
  options: {
    display: 'flex',
    gap: '25px',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: '20px'
  },
  option: {
    flex: '1 1 45%',
    minWidth: '220px',
    background: 'rgba(255,255,255,0.5)',
    padding: '20px',
    borderRadius: '15px',
    border: '2px solid transparent',
    transition: 'all 0.3s ease',
    cursor: 'pointer'
  },
  optionDesc: {
    color: '#64748b',
    fontSize: '14px',
    marginBottom: '15px',
    lineHeight: '1.5'
  },
  btn: {
    display: 'inline-block',
    padding: '12px 25px',
    borderRadius: '12px',
    border: 'none',
    cursor: 'pointer',
    fontWeight: '700',
    color: 'white',
    textDecoration: 'none',
    boxShadow: '0 8px 20px rgba(0,0,0,0.15)',
    transition: 'all 0.2s ease',
    fontFamily: "'Inter', sans-serif",
    fontSize: '15px',
    textTransform: 'uppercase',
    letterSpacing: '0.5px'
  },
  btnLogin: {
    background: 'linear-gradient(135deg, #29B6F6, #1976D2)'
  },
  btnGuest: {
    background: 'linear-gradient(135deg, #FFC107, #FF9800)',
    color: '#1a365d',
    fontWeight: '800'
  },
  backBtn: {
    background: 'linear-gradient(135deg, #6c757d, #495057)'
  },
  // Form styles
  formContainer: {
    background: 'rgba(255,255,255,0.95)',
    borderRadius: '20px',
    padding: '30px',
    boxShadow: '0 15px 35px rgba(26,54,93,0.15)',
    border: '2px solid rgba(26,54,93,0.1)',
    backdropFilter: 'blur(10px)',
    maxWidth: '400px',
    width: '100%'
  },
  formLogo: {
    maxWidth: '100px',
    height: 'auto',
    objectFit: 'contain',
    filter: 'drop-shadow(2px 2px 4px rgba(26,54,93,0.2))',
    borderRadius: '8px'
  },
  formGroup: {
    marginBottom: '20px',
    textAlign: 'left'
  },
  label: {
    display: 'block',
    marginBottom: '8px',
    fontWeight: 'bold',
    color: '#1a365d'
  },
  input: {
    width: '100%',
    padding: '12px',
    border: '2px solid rgba(26,54,93,0.2)',
    borderRadius: '10px',
    fontSize: '16px',
    boxSizing: 'border-box',
    transition: 'all 0.3s ease'
  },
  message: {
    padding: '12px',
    borderRadius: '10px',
    marginBottom: '20px',
    fontSize: '14px'
  },
  divider: {
    textAlign: 'center', 
    margin: '15px 0', 
    color: '#6c757d', 
    fontSize: '14px'
  }
};

export default AuthForm;