CREATE TABLE IF NOT EXISTS aigzt_unified_admin_nonces(
 nonce TEXT PRIMARY KEY,
 expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS aigzt_unified_admin_nonces_expiry ON aigzt_unified_admin_nonces(expires_at);
