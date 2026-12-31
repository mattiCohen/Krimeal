-- הקראת מתכונים בקול: כל קטע שמע נוצר פעם אחת ונשמר (לפי תוכן הטקסט)
CREATE TABLE IF NOT EXISTS tts_cache (
  hash       TEXT PRIMARY KEY,
  url        TEXT        NOT NULL,
  chars      INTEGER     NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
