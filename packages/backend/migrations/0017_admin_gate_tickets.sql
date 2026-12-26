-- Admin sign-in from the learner sign-in screen (matrstudio.com), see packages/backend/ADMIN-AUTH.md
-- "Sign in from the learner screen". Two kinds of short-lived, single-use tickets, both stored only as
-- a hash of a random 256-bit token:
--   challenge  issued after a correct admin password, lets the next step submit the 2-step code (5 min)
--   handoff    issued after a correct code, exchanged on admin.matrstudio.com (behind Access) for the
--              real admin session cookie (60 s)
-- A ticket is spent with one conditional UPDATE (used_at IS NULL), so two requests cannot both win.

CREATE TABLE admin_gate_tickets (
  id         TEXT    PRIMARY KEY NOT NULL,
  kind       TEXT    NOT NULL CHECK (kind IN ('challenge', 'handoff')),
  token_hash TEXT    NOT NULL UNIQUE,
  admin_id   TEXT    NOT NULL REFERENCES admin_users (id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  expires_at INTEGER NOT NULL,
  used_at    INTEGER
);
CREATE INDEX idx_admin_gate_tickets_expires ON admin_gate_tickets (expires_at);
