-- Roles refer to the existing verified account; no secondary login system.
-- The owner is provisioned as an immutable account ID in Worker config, never by form/email claim.
CREATE TABLE IF NOT EXISTS aigzt_admin_roles(
 user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 role TEXT NOT NULL CHECK(role IN ('analyst')),
 updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_model_usage_receipts_started_at ON model_usage_receipts(started_at);
CREATE INDEX IF NOT EXISTS ix_daily_model_usage_day ON daily_model_usage(day);
CREATE INDEX IF NOT EXISTS ix_aigzt_users_created_at ON users(created_at);
CREATE INDEX IF NOT EXISTS ix_aigzt_sessions_user_created_at ON sessions(user_id,created_at);
CREATE TABLE IF NOT EXISTS aigzt_admin_audit(
 id TEXT PRIMARY KEY,
 actor_user_id TEXT NOT NULL,
 target_user_id TEXT NOT NULL,
 action TEXT NOT NULL CHECK(action IN ('grant_analyst','revoke_analyst','disable_user','enable_user')),
 created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_aigzt_admin_audit_time ON aigzt_admin_audit(created_at DESC,id);
-- Disabled accounts remain in the original users table; existing sessions are revoked.
CREATE TABLE IF NOT EXISTS aigzt_admin_disabled_users(
 user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 disabled_at INTEGER NOT NULL,
 disabled_by TEXT NOT NULL
);
