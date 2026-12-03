-- Sparse runtime changes to the checked-in free-tool catalog, keyed by the existing card identity.
CREATE TABLE IF NOT EXISTS aigzt_admin_tool_overrides (
 tool_key TEXT PRIMARY KEY NOT NULL,
 kind TEXT NOT NULL CHECK(kind IN ('native','external')),
 url TEXT,
 is_seed INTEGER NOT NULL CHECK(is_seed IN (0,1)),
 patch_json TEXT NOT NULL CHECK(json_valid(patch_json) AND json_type(patch_json)='object'),
 rank INTEGER CHECK(rank BETWEEN 0 AND 100000),
 enabled INTEGER NOT NULL CHECK(enabled IN (0,1)),
 revision INTEGER NOT NULL CHECK(revision>0),
 action TEXT NOT NULL CHECK(action IN ('create','edit','unpublish','republish')),
 actor_id TEXT NOT NULL,
 updated_at INTEGER NOT NULL,
 CHECK((kind='external' AND url IS NOT NULL AND tool_key='site:'||url)
    OR (kind='native' AND is_seed=1 AND url IS NULL AND tool_key IN ('model:tool:ocr','model:tool:search','model:tool:translate')))
);
CREATE TABLE IF NOT EXISTS aigzt_admin_tool_audit (
 tool_key TEXT NOT NULL,
 revision INTEGER NOT NULL,
 actor_id TEXT NOT NULL,
 action TEXT NOT NULL CHECK(action IN ('create','edit','unpublish','republish')),
 old_enabled INTEGER CHECK(old_enabled IN (0,1)),
 new_enabled INTEGER NOT NULL CHECK(new_enabled IN (0,1)),
 old_rank INTEGER,
 new_rank INTEGER,
 old_patch_json TEXT,
 new_patch_json TEXT NOT NULL,
 created_at INTEGER NOT NULL,
 PRIMARY KEY(tool_key,revision)
);
CREATE INDEX IF NOT EXISTS ix_aigzt_admin_tool_audit_time ON aigzt_admin_tool_audit(created_at DESC,tool_key);
CREATE TRIGGER IF NOT EXISTS aigzt_admin_tool_audit_insert AFTER INSERT ON aigzt_admin_tool_overrides BEGIN
 INSERT INTO aigzt_admin_tool_audit(tool_key,revision,actor_id,action,old_enabled,new_enabled,old_rank,new_rank,old_patch_json,new_patch_json,created_at)
 VALUES(NEW.tool_key,NEW.revision,NEW.actor_id,NEW.action,CASE WHEN NEW.is_seed=1 THEN 1 ELSE NULL END,NEW.enabled,NULL,NEW.rank,NULL,NEW.patch_json,NEW.updated_at);
END;
CREATE TRIGGER IF NOT EXISTS aigzt_admin_tool_audit_update AFTER UPDATE ON aigzt_admin_tool_overrides BEGIN
 INSERT INTO aigzt_admin_tool_audit(tool_key,revision,actor_id,action,old_enabled,new_enabled,old_rank,new_rank,old_patch_json,new_patch_json,created_at)
 VALUES(NEW.tool_key,NEW.revision,NEW.actor_id,NEW.action,OLD.enabled,NEW.enabled,OLD.rank,NEW.rank,OLD.patch_json,NEW.patch_json,NEW.updated_at);
END;
