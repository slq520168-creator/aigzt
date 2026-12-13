CREATE TABLE IF NOT EXISTS login_failure_backoff (fingerprint TEXT NOT NULL PRIMARY KEY, failures INTEGER NOT NULL, expires_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS ix_login_failure_backoff_expiry ON login_failure_backoff(expires_at);
