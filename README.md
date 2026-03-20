# Exam #3: "Indovina la Frase"

## Student: s345277 BUONASERA GIUSEPPE

## React Client Application Routes

- Route `/`: homepage che permette all'utente di effettuare il login o giocare in modalità ospite
- Route `/login`: form di autenticazione per utenti registrati
- Route `/dashboard`: dashboard principale che mostra statistiche utente (monete, partite giocate) e gestione partite. Accessibile sia per utenti autenticati che ospiti
- Route `/game`: interfaccia di gioco "Indovina la Frase" con timer 60 secondi, frase nascosta e tastiera virtuale
- Route `*`: pagina 404 per route non esistenti

## API Server

- **POST** `/api/auth/login`
  - Request body: `{ username: string, password: string }`
  - Response: User object `{ id, username, coins, games }` o errore 401
  - Autentica l'utente e crea una sessione

- **POST** `/api/auth/logout`
  - No parameters
  - Response: risponde con stato 200
  - Termina la sessione dell'utente

- **GET** `/api/users/me`
  - Richiede autenticazione, recupera id utente dalla sessione
  - Response: `{ id, username, coins, games }`
  - Ottiene le informazioni dell'utente corrente autenticato

- **GET** `/api/users/me/stats`
  - Richiede autenticazione, recupera id utente dalla sessione
  - Response: `{ coins, totalGames }`
  - Recupera le statistiche dell'utente (monete disponibili e partite giocate)

- **GET** `/api/letters`
  - No parameters
  - Response: `[{ char, score }, ...]` (array di 26 lettere con punteggi)
  - Ottiene tutte le lettere dell'alfabeto con i relativi punteggi

- **POST** `/api/letters/buy`
  - Request body: `{ letter: string, userId: number }`
  - Response: `{ cost, isPresent, maskedPhrase, message }`
  - Acquista una lettera per utenti autenticati, detraendo monete dal saldo

- **POST** `/api/letters/guest/buy`
  - Request body: `{ letter: string, userId: string }`
  - Response: `{ cost: 0, isPresent, maskedPhrase, message }`
  - Acquista una lettera gratuitamente per utenti ospiti

- **GET** `/api/sentences/random`
  - Session: utilizza la sessione per identificare il tipo di utente
  - Response: `{ id }`
  - Ottiene ID casuale di una frase (1-3 per ospiti, 1-28 per autenticati)

- **GET** `/api/sentences/:id`
  - URL param: `id` (sentence ID)
  - Response: `{ id, phrase }` con frase mascherata se partita attiva
  - Recupera una frase specifica per ID, mascherata se l'utente ha una partita in corso

- **GET** `/api/games/status/:userId`
  - URL param: `userId` (user ID)
  - Response: `{ currentGame, timer, isCompleted, maskedPhrase }`
  - Verifica lo stato della partita corrente per utenti autenticati

- **POST** `/api/games/start/:userId`
  - URL param: `userId` (user ID)
  - Request body: `{ sentenceId: number }`
  - Response: `{ gameId, message }`
  - Avvia una nuova partita per utenti autenticati con timer di 60 secondi

- **DELETE** `/api/games/end/:userId`
  - URL param: `userId` (user ID)
  - Response: `{ message }`
  - Termina o abbandona la partita corrente per utenti autenticati

- **POST** `/api/games/action/:userId`
  - URL param: `userId` (user ID)
  - Request body: `{ action: "timeout"|"complete"|"abandon"|"guess", phrase?: string }`
  - Response: `{ success, coinsEarned?, message }`
  - Esegue azioni di gioco (timeout, completamento, abbandono, tentativo) per utenti autenticati

- **GET** `/api/games/guest/status`
  - Session: utilizza la sessione per identificare l'utente ospite
  - Response: `{ currentGame, timer, isCompleted, maskedPhrase }`
  - Verifica lo stato della partita corrente per utenti ospiti

- **POST** `/api/games/guest/start`
  - Request body: `{ sentenceId: number, userId: string }`
  - Response: `{ gameId, message }`
  - Avvia una nuova partita per utenti ospiti con lettere gratuite

- **DELETE** `/api/games/guest/end`
  - Request body: `{ userId: string }`
  - Response: `{ message }`
  - Termina o abbandona la partita corrente per utenti ospiti

- **POST** `/api/games/guest/action`
  - Request body: `{ action: "timeout"|"complete"|"abandon"|"guess", phrase?: string, userId: string }`
  - Response: `{ success, message }`
  - Esegue azioni di gioco per utenti ospiti

## Database Tables

- Table `users` - contiene id (INTEGER), username (TEXT), password_hash (TEXT), salt (TEXT), coins (INTEGER), games (INTEGER) per l'autenticazione e gestione utenti registrati
- Table `sentences` - contiene id (INTEGER), phrase (TEXT) con 28 frasi inglesi di 30-50 caratteri per il gioco
- Table `lettere` - contiene char (TEXT), score (INTEGER) con 26 lettere dell'alfabeto e relativi punteggi
- Table `games` - contiene id (INTEGER), user_id (TEXT), phrase_id (INTEGER), vocale_usata (BOOLEAN), lettere_usate (TEXT), created_at (DATETIME), updated_at (DATETIME) per tracciare le partite e il loro stato

## Main React Components

- `AuthForm (in AuthForm.jsx)`: form di autenticazione con username/password e opzione modalità ospite, gestisce validazione e errori di input
- `UserDashboard (in UserDashboard.jsx)`: dashboard principale che mostra statistiche utente e controlli di gioco, supporta sia utenti autenticati che ospiti
- `GamePage (in GamePage.jsx)`: interfaccia principale di gioco con timer, visualizzazione frase e tastiera virtuale per l'acquisto di lettere
- `GameTimer (in GameTimer.jsx)`: timer di countdown di 60 secondi con feedback visivo per la gestione del tempo di gioco

## Screenshot

![Screenshot](./img/Screenshot.png)

## Users Credentials

- Alessandro, password123 (100 coins, 0 games played)
- Marco, password123 (50 coins, 2 games played)  
- Gabriele, password123 (0 coins, 5 games played)