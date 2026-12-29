-- הגדרות האתר (למשל צליל הטיימר במצב בישול)
CREATE TABLE IF NOT EXISTS settings (
  key        TEXT PRIMARY KEY,
  value      TEXT        NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
INSERT INTO settings (key, value) VALUES ('timer_sound', 'bells') ON CONFLICT (key) DO NOTHING;
