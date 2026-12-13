CREATE TABLE IF NOT EXISTS attachment_storage_cycle (
 id INTEGER PRIMARY KEY CHECK(id=1),
 bytes INTEGER NOT NULL DEFAULT 0 CHECK(bytes>=0),
 seeded INTEGER NOT NULL DEFAULT 0 CHECK(seeded IN(0,1)),
 cutoff INTEGER,
 next_cleanup INTEGER NOT NULL DEFAULT 0
);
INSERT OR IGNORE INTO attachment_storage_cycle(id) VALUES(1);
CREATE TABLE IF NOT EXISTS attachment_storage_objects (
 object_key TEXT PRIMARY KEY,
 bytes INTEGER NOT NULL CHECK(bytes>0),
 stored_at INTEGER NOT NULL,
 protected_until INTEGER NOT NULL,
 confirmed INTEGER NOT NULL DEFAULT 0 CHECK(confirmed IN(0,1)),
 claim_token TEXT,
 claim_until INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS ix_attachment_cycle_stored ON attachment_storage_objects(stored_at,object_key);
CREATE INDEX IF NOT EXISTS ix_attachment_cycle_unconfirmed ON attachment_storage_objects(confirmed,stored_at);
CREATE INDEX IF NOT EXISTS ix_attachment_cycle_claim ON attachment_storage_objects(claim_token);
CREATE TRIGGER IF NOT EXISTS attachment_cycle_add AFTER INSERT ON attachment_storage_objects WHEN NEW.confirmed=1
BEGIN
 UPDATE attachment_storage_cycle SET bytes=bytes+NEW.bytes WHERE id=1;
END;
CREATE TRIGGER IF NOT EXISTS attachment_cycle_confirm AFTER UPDATE OF confirmed ON attachment_storage_objects WHEN OLD.confirmed=0 AND NEW.confirmed=1
BEGIN
 UPDATE attachment_storage_cycle SET bytes=bytes+NEW.bytes WHERE id=1;
END;
CREATE TRIGGER IF NOT EXISTS attachment_cycle_remove AFTER DELETE ON attachment_storage_objects WHEN OLD.confirmed=1
BEGIN
 UPDATE attachment_storage_cycle SET bytes=bytes-OLD.bytes WHERE id=1;
END;
