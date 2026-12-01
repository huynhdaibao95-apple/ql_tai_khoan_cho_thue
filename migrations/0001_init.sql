CREATE TABLE accounts (
  id            TEXT PRIMARY KEY,
  service       TEXT NOT NULL,
  account       TEXT NOT NULL,
  password      TEXT NOT NULL DEFAULT '',
  customer      TEXT NOT NULL DEFAULT '',
  phone         TEXT NOT NULL DEFAULT '',
  email         TEXT NOT NULL DEFAULT '',
  zalo          TEXT NOT NULL DEFAULT '',
  fb            TEXT NOT NULL DEFAULT '',
  start_date    TEXT NOT NULL DEFAULT '',
  end_date      TEXT NOT NULL DEFAULT '',
  price         INTEGER,
  status        TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'cancelled')),
  note          TEXT NOT NULL DEFAULT '',
  last_notified TEXT NOT NULL DEFAULT '',
  updated_at    TEXT NOT NULL DEFAULT '',
  -- chữ thường, bỏ dấu: để tìm kiếm tiếng Việt không phân biệt hoa thường / dấu
  search_text   TEXT NOT NULL DEFAULT ''
);
CREATE INDEX idx_accounts_status_end ON accounts (status, end_date);
CREATE INDEX idx_accounts_service ON accounts (service);

CREATE TABLE users (
  username      TEXT PRIMARY KEY COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'staff' CHECK (role IN ('admin', 'staff')),
  name          TEXT NOT NULL DEFAULT '',
  active        INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  username   TEXT NOT NULL COLLATE NOCASE REFERENCES users (username) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
CREATE INDEX idx_sessions_user ON sessions (username);

CREATE TABLE login_attempts (
  username   TEXT PRIMARY KEY,
  fails      INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE TABLE config (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE logs (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  time    TEXT NOT NULL,
  type    TEXT NOT NULL,
  channel TEXT NOT NULL,
  result  TEXT NOT NULL,
  detail  TEXT NOT NULL DEFAULT ''
);

CREATE TABLE revenue (
  id         TEXT PRIMARY KEY,
  date       TEXT NOT NULL,
  account_id TEXT NOT NULL DEFAULT '',
  service    TEXT NOT NULL DEFAULT '',
  account    TEXT NOT NULL DEFAULT '',
  customer   TEXT NOT NULL DEFAULT '',
  amount     INTEGER NOT NULL,
  type       TEXT NOT NULL CHECK (type IN ('new', 'renew')),
  note       TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE INDEX idx_revenue_date ON revenue (date);

-- mỗi ngày cron chỉ gửi báo cáo 1 lần
CREATE TABLE cron_runs (
  day TEXT PRIMARY KEY
);
