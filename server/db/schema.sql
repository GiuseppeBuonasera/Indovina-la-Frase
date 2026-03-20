-- Database per il gioco "Indovina la Frase"

-- Abilita foreign keys
PRAGMA foreign_keys = ON;

-- ========================================
-- TABELLA USERS
-- ========================================
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    salt TEXT NOT NULL,
    coins INTEGER DEFAULT 100,
    games INTEGER DEFAULT 0
);

-- Dati utenti di test (password: "password123" con hash SHA-256)
INSERT INTO users (username, password, salt, coins, games) VALUES
('Alessandro', 'dbd79c559df8abe8340da7623e5c0ed6d8429a11b4b00f830c5eacf1080fa811', '1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d', 100, 0), 
('Marco', 'f593f5c0d4159cf832318a66bb47a0de8062f5cd739f9fde4985db126bb9827e', '2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7', 50, 2),   
('Gabriele', 'c5b7dcb2beae2ebb991d75309eb5db47d7f4292ed5ac61d125be023fcae44d3f', '3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8', 0, 5);  

-- ========================================
-- TABELLA SENTENCES
-- ========================================
CREATE TABLE sentences (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    phrase TEXT NOT NULL,
    length INTEGER NOT NULL
);

-- Frasi per utenti NON autenticati (prime 3 posizioni)
INSERT INTO sentences (phrase, length) VALUES
('welcome to our amazing word guessing game', 42),
('have fun solving this exciting puzzle today', 43),
('good luck with your first practice round', 39);

-- Frasi per utenti autenticati
INSERT INTO sentences (phrase, length) VALUES
('the quick brown fox jumps over lazy dog', 39),
('knowledge is power but practice makes perfect', 43),
('every cloud has a silver lining somewhere', 41),
('actions speak louder than words ever will', 41),
('time flies when you are having real fun', 39),
('better late than never but never too late', 42),
('the pen is mightier than the sharp sword', 41),
('fortune favors the bold and brave hearts', 40),
('where there is a will there is always way', 42),
('practice makes perfect in every single field', 44),
('life is what happens while making other plans', 45),
('the early bird catches the fattest worm today', 46),
('rome was not built in a single day or night', 44),
('good things come to those who wait patiently', 45),
('a picture is worth more than thousand words', 44),
('money cannot buy happiness or true love ever', 45),
('the grass is always greener on other side', 42),
('you cannot judge a book by its front cover', 42),
('when life gives you lemons make sweet juice', 43),
('all that glitters is definitely not real gold', 45),
('the best things in life are completely free', 44),
('honesty is the best policy in every situation', 46),
('two heads are better than one single brain', 42),
('the journey of thousand miles starts with step', 47),
('beauty is in the eye of the keen beholder', 42);

-- ========================================
-- TABELLA LETTERS
-- ========================================
CREATE TABLE lettere (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    lettera CHAR(1) NOT NULL,
    punteggio INTEGER NOT NULL
);

-- Inserimento delle lettere dell'alfabeto con punteggi
INSERT INTO lettere (lettera, punteggio) VALUES
-- 10 punti → Tutte le vocali
('A', 10),
('E', 10),
('I', 10),
('O', 10),
('U', 10),
-- 5 punti → T, N, H, S, R
('T', 5),
('N', 5),
('H', 5),
('S', 5),
('R', 5),
-- 4 punti → L, D, C, M
('L', 4),
('D', 4),
('C', 4),
('M', 4),
-- 3 punti → W, Y, F, G
('W', 3),
('Y', 3),
('F', 3),
('G', 3),
-- 2 punti → P, B, V, K
('P', 2),
('B', 2),
('V', 2),
('K', 2),
-- 1 punto → J, X, Q, Z
('J', 1),
('X', 1),
('Q', 1),
('Z', 1);

-- ========================================
-- TABELLA GAMES
-- ========================================
CREATE TABLE games (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT,  -- Può essere session ID (TEXT) per guest o user ID numerico per utenti autenticati
    phrase_id INTEGER NOT NULL,
    vocale_usata BOOLEAN DEFAULT 0, -- 0 = nessuna vocale usata, 1 = vocale già usata
    lettere_usate TEXT DEFAULT '', -- Lista delle lettere usate separate da virgola
    created_at DATETIME DEFAULT (datetime('now', 'localtime')), -- Timestamp creazione per cleanup automatico
    updated_at DATETIME DEFAULT (datetime('now', 'localtime')), -- Timestamp ultimo aggiornamento
    FOREIGN KEY (phrase_id) REFERENCES sentences(id) ON DELETE CASCADE
    -- Nota: FK su users rimossa intenzionalmente per supportare guest users con session ID
);

-- ========================================
-- QUERY DI VERIFICA
-- ========================================

-- Verifica utenti
SELECT 'USERS:' as info;
SELECT id, username, coins, games FROM users;

-- Verifica prime 5 frasi (3 per guest, 2+ per utenti autenticati)
SELECT 'PRIME 5 FRASI:' as info;  
SELECT id, phrase, length FROM sentences LIMIT 5;

-- Verifica lettere con punteggi
SELECT 'LETTERE (campione):' as info;
SELECT lettera, punteggio FROM lettere WHERE lettera IN ('A','E','I','O','U','T','N','Z') ORDER BY punteggio DESC, lettera;

-- Verifica partite attive (se presenti)
SELECT 'PARTITE ATTIVE:' as info;
SELECT g.id, g.user_id, s.phrase, g.vocale_usata, g.created_at
FROM games g 
LEFT JOIN sentences s ON g.phrase_id = s.id
ORDER BY g.created_at DESC;