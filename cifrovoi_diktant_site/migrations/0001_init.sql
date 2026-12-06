-- Цифровой диктант: базовая схема (демо-авторизация)
-- Ребёнок: только ник (без пароля, по ТЗ). Взрослый: email + пароль (PBKDF2-хеш).

CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  role          TEXT NOT NULL CHECK (role IN ('kid', 'adult')),
  nickname      TEXT COLLATE NOCASE,
  email         TEXT,
  password_hash TEXT,
  password_salt TEXT,
  avatar        TEXT NOT NULL DEFAULT '🛡️',
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_nickname ON users (nickname) WHERE nickname IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email ON users (email) WHERE email IS NOT NULL;

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions (user_id);

CREATE TABLE IF NOT EXISTS attempts (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  score       INTEGER NOT NULL,
  max_score   INTEGER NOT NULL,
  correct     INTEGER NOT NULL,
  total       INTEGER NOT NULL,
  accuracy    INTEGER NOT NULL,
  best_streak INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_attempts_score ON attempts (score DESC, accuracy DESC, created_at DESC);
