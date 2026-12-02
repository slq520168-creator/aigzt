-- An immutable receipt and its daily increment commit in the same transaction.
-- Existing daily rows and UTC historical buckets are left in place.
CREATE TABLE IF NOT EXISTS model_usage_receipts (
 event_id TEXT PRIMARY KEY NOT NULL,
 user_id TEXT NOT NULL,
 day TEXT NOT NULL,
 mode TEXT NOT NULL,
 provider TEXT NOT NULL,
 model TEXT NOT NULL,
 actual_provider TEXT NOT NULL,
 actual_model TEXT NOT NULL,
 level TEXT NOT NULL,
 features TEXT NOT NULL CHECK(json_valid(features)),
 started_at INTEGER NOT NULL,
 succeeded INTEGER NOT NULL CHECK(succeeded IN (0,1)),
 input_tokens INTEGER,
 output_tokens INTEGER,
 total_tokens INTEGER,
 cost_usd REAL CHECK(cost_usd >= 0)
);
CREATE INDEX IF NOT EXISTS ix_model_usage_receipts_user_day ON model_usage_receipts(user_id,day);

CREATE TRIGGER IF NOT EXISTS apply_model_usage_receipt
AFTER INSERT ON model_usage_receipts
BEGIN
 INSERT INTO daily_model_usage
 (user_id,day,mode,provider,model,actual_provider,actual_model,level,requests,succeeded,failed,reported,input_tokens,output_tokens,total_tokens)
 VALUES (NEW.user_id,NEW.day,NEW.mode,NEW.provider,NEW.model,NEW.actual_provider,NEW.actual_model,NEW.level,
  1,NEW.succeeded,1-NEW.succeeded,NEW.total_tokens IS NOT NULL,
  COALESCE(NEW.input_tokens,0),COALESCE(NEW.output_tokens,0),COALESCE(NEW.total_tokens,0))
 ON CONFLICT(user_id,day,mode,provider,model,actual_provider,actual_model,level) DO UPDATE SET
  requests=requests+1,succeeded=succeeded+excluded.succeeded,failed=failed+excluded.failed,
  reported=reported+excluded.reported,input_tokens=input_tokens+excluded.input_tokens,
  output_tokens=output_tokens+excluded.output_tokens,total_tokens=total_tokens+excluded.total_tokens;
END;

CREATE TABLE IF NOT EXISTS usage_maintenance_lease (
 scope TEXT PRIMARY KEY NOT NULL,
 next_at INTEGER NOT NULL
);
