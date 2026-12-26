-- Dedicated learner notification kinds for review decisions and profile moderation, instead of
-- reusing 'support-reply'. SQLite cannot widen a CHECK, so the table is rebuilt (nothing points at it).
-- Backward compatible: every old kind stays allowed, so a Worker from before this migration keeps working.
CREATE TABLE notifications_v2 (
  id         TEXT    PRIMARY KEY,
  user_id    TEXT    NOT NULL REFERENCES user(id) ON DELETE CASCADE,
  kind       TEXT    NOT NULL CHECK (kind IN
               ('path-reminder', 'new-lesson', 'support-reply', 'report-fixed', 'report-cant-reproduce',
                'submission-approved', 'submission-changes', 'submission-declined',
                'profile-hidden', 'profile-report-actioned')),
  title      TEXT    NOT NULL,
  body       TEXT    NOT NULL,
  href       TEXT,
  created_at INTEGER NOT NULL,
  read_at    INTEGER
);
INSERT INTO notifications_v2 (id, user_id, kind, title, body, href, created_at, read_at)
  SELECT id, user_id, kind, title, body, href, created_at, read_at FROM notifications;
DROP TABLE notifications;
ALTER TABLE notifications_v2 RENAME TO notifications;
CREATE INDEX idx_notifications_user ON notifications (user_id, created_at DESC);
