-- Coarse first-party navigation analytics in the existing D1.
-- Visitor IDs are pseudonymous SHA-256 digests; no IP address or full URL is stored here.
CREATE TABLE IF NOT EXISTS aigzt_admin_visits (
  at INTEGER NOT NULL,
  visitor_hash TEXT NOT NULL,
  source TEXT NOT NULL,
  country TEXT,
  region TEXT,
  device TEXT NOT NULL CHECK(device IN ('mobile','tablet','desktop','unknown')),
  traffic TEXT NOT NULL CHECK(traffic IN ('verified_bot','suspected_bot','likely_human','unknown'))
);
CREATE INDEX IF NOT EXISTS ix_aigzt_admin_visits_at ON aigzt_admin_visits(at);
CREATE TABLE IF NOT EXISTS aigzt_admin_analytics_meta (
  key TEXT PRIMARY KEY,
  value INTEGER NOT NULL
);

-- Keep raw IPs only in successful account-login history, with scheduled expiry.
CREATE TABLE IF NOT EXISTS aigzt_admin_login_history (
  id INTEGER PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  at INTEGER NOT NULL,
  ip TEXT,
  country TEXT,
  region TEXT,
  device TEXT NOT NULL CHECK(device IN ('mobile','tablet','desktop','unknown'))
);
CREATE INDEX IF NOT EXISTS ix_aigzt_admin_login_history_at ON aigzt_admin_login_history(at DESC,id DESC);
CREATE INDEX IF NOT EXISTS ix_aigzt_admin_login_history_user_at ON aigzt_admin_login_history(user_id,at DESC,id DESC);
