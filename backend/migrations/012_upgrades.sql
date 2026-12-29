-- זמן הכנה בטקסט חופשי ("5 שעות", "לילה במקרר"). prep_minutes נשאר בשביל הסינון בתפריט
ALTER TABLE recipes ADD COLUMN IF NOT EXISTS prep_text TEXT NOT NULL DEFAULT '';
UPDATE recipes SET prep_text = CASE
    WHEN prep_minutes = 60 THEN 'שעה'
    WHEN prep_minutes = 120 THEN 'שעתיים'
    WHEN prep_minutes % 60 = 0 THEN (prep_minutes / 60) || ' שעות'
    ELSE prep_minutes || ' דקות' END
  WHERE prep_text = '' AND prep_minutes IS NOT NULL AND prep_minutes > 0;

-- תפריטים לאירוע: "תפריט לשבת", "לחג", "לאירוח גדול"
CREATE TABLE IF NOT EXISTS collections (
  id           SERIAL PRIMARY KEY,
  name         TEXT        NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 80),
  description  TEXT        NOT NULL DEFAULT '',
  is_published BOOLEAN     NOT NULL DEFAULT TRUE,
  sort_order   INTEGER     NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS collection_recipes (
  collection_id INTEGER NOT NULL REFERENCES collections (id) ON DELETE CASCADE,
  recipe_id     INTEGER NOT NULL REFERENCES recipes (id) ON DELETE CASCADE,
  sort_order    INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (collection_id, recipe_id)
);

-- "הכנתי את זה!": תמונות של אורחים. מוצגות רק אחרי אישור של השפים
CREATE TABLE IF NOT EXISTS user_photos (
  id         SERIAL PRIMARY KEY,
  recipe_id  INTEGER     NOT NULL REFERENCES recipes (id) ON DELETE CASCADE,
  user_id    INTEGER     NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  image_url  TEXT        NOT NULL,
  caption    TEXT        NOT NULL DEFAULT '' CHECK (length(caption) <= 200),
  approved   BOOLEAN     NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS user_photos_recipe_idx ON user_photos (recipe_id, approved);

-- תגובות: עריכה ותגובות באימוג'י
ALTER TABLE comments ADD COLUMN IF NOT EXISTS edited_at TIMESTAMPTZ;
CREATE TABLE IF NOT EXISTS comment_reactions (
  comment_id INTEGER NOT NULL REFERENCES comments (id) ON DELETE CASCADE,
  user_id    INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  emoji      TEXT    NOT NULL CHECK (length(emoji) <= 16),
  PRIMARY KEY (comment_id, user_id, emoji)
);

-- הודעות בניהול: מה כל שף קרא. בלי שורה כאן – נקרא אם הגיע לפני activity_seen_at
CREATE TABLE IF NOT EXISTS activity_reads (
  user_id  INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  item_key TEXT    NOT NULL,
  is_read  BOOLEAN NOT NULL,
  PRIMARY KEY (user_id, item_key)
);
