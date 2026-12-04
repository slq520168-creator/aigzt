-- Match the existing history queries without changing pagination, ordering or quota.
CREATE INDEX IF NOT EXISTS ix_aigzt_image_jobs_user_message_day
  ON image_jobs(user_id,message_id,charged_day);
CREATE INDEX IF NOT EXISTS ix_aigzt_chats_active_order
  ON chats(user_id,pinned_at DESC,updated_at DESC,id DESC)
  WHERE archived_at=0;
-- Only terminal receipts participate in the existing bounded expiry sweep.
CREATE INDEX IF NOT EXISTS ix_aigzt_receipts_terminal_created
  ON imai_request_receipts(created_at)
  WHERE state IN ('complete','retryable');
