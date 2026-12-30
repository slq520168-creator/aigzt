-- Existing conversations may contain several modes: do not guess or rewrite their history.
ALTER TABLE chats ADD COLUMN history_mode TEXT NOT NULL DEFAULT 'legacy'
 CHECK(history_mode IN ('legacy','auto','free','personal'));
CREATE INDEX IF NOT EXISTS ix_aigzt_chats_mode_order
 ON chats(user_id,history_mode,archived_at,pinned_at DESC,updated_at DESC,id DESC);
