-- Explicit platform control overrides. Absence preserves the deployed routing policy.
CREATE TABLE IF NOT EXISTS aigzt_admin_route_controls(
 kind TEXT NOT NULL CHECK(kind IN ('model','connector')),
 key TEXT NOT NULL CHECK(length(key)<=256),
 enabled INTEGER NOT NULL CHECK(enabled IN (0,1)),
 revision INTEGER NOT NULL CHECK(revision>=1),
 changed_by TEXT NOT NULL,
 updated_at INTEGER NOT NULL,
 PRIMARY KEY(kind,key)
);
CREATE TABLE IF NOT EXISTS aigzt_admin_route_audit(
 id INTEGER PRIMARY KEY,
 kind TEXT NOT NULL,
 key TEXT NOT NULL,
 enabled INTEGER NOT NULL,
 revision INTEGER NOT NULL,
 actor_user_id TEXT NOT NULL,
 created_at INTEGER NOT NULL,
 UNIQUE(kind,key,revision)
);
CREATE TRIGGER IF NOT EXISTS aigzt_admin_route_audit_first
AFTER INSERT ON aigzt_admin_route_controls
BEGIN
 INSERT INTO aigzt_admin_route_audit(kind,key,enabled,revision,actor_user_id,created_at)
 VALUES(NEW.kind,NEW.key,NEW.enabled,NEW.revision,NEW.changed_by,NEW.updated_at);
END;
CREATE TRIGGER IF NOT EXISTS aigzt_admin_route_audit_next
AFTER UPDATE ON aigzt_admin_route_controls WHEN NEW.enabled!=OLD.enabled
BEGIN
 INSERT INTO aigzt_admin_route_audit(kind,key,enabled,revision,actor_user_id,created_at)
 VALUES(NEW.kind,NEW.key,NEW.enabled,NEW.revision,NEW.changed_by,NEW.updated_at);
END;
