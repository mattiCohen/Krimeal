-- התראות לאורחים: כשהשפים עונים לתגובה שלכם.
-- ההתראות נגזרות מהתשובות עצמן; כאן נשמר רק מה נקרא
ALTER TABLE users ADD COLUMN IF NOT EXISTS notifications_seen_at TIMESTAMPTZ NOT NULL DEFAULT now();
CREATE TABLE IF NOT EXISTS notification_reads (
  user_id    INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  comment_id INTEGER NOT NULL REFERENCES comments (id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, comment_id)
);
