-- 002: חלוקת מתכונים לחדרים, גלריית תמונות לכל חדר וקטגוריות של תפריט מסעדה

-- קטגוריות התפריט, לפי הסדר שבו הן מופיעות בתפריט
CREATE TABLE IF NOT EXISTS categories (
  id          SERIAL  PRIMARY KEY,
  name        TEXT    NOT NULL UNIQUE,
  sort_order  INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT categories_name_not_blank CHECK (length(trim(name)) > 0)
);

INSERT INTO categories (name, sort_order) VALUES
  ('לחמים ומטבלים', 10),
  ('ראשונות',       20),
  ('מרקים',         30),
  ('סלטים',         40),
  ('פסטות',         50),
  ('עיקריות',       60),
  ('דגים',          70),
  ('תוספות',        80),
  ('מאפים ופיצות',  90),
  ('קינוחים',       100),
  ('עוגות ועוגיות', 110),
  ('משקאות',        120)
ON CONFLICT (name) DO NOTHING;

-- ברירת המחדל הקודמת הייתה "מנות עיקריות"
UPDATE recipes SET category = 'עיקריות' WHERE category = 'מנות עיקריות';
ALTER TABLE recipes ALTER COLUMN category SET DEFAULT 'עיקריות';

-- קטגוריות שכבר הוקלדו במתכונים קיימים נשמרות בסוף התפריט
INSERT INTO categories (name, sort_order)
SELECT DISTINCT category, 1000 FROM recipes
ON CONFLICT (name) DO NOTHING;

-- לאיזה חדר המנה שייכת: kitchen / lounge / terrace
ALTER TABLE recipes
  ADD COLUMN IF NOT EXISTS area_slug TEXT
  REFERENCES areas (slug) ON UPDATE CASCADE ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS recipes_area_idx ON recipes (area_slug);

-- טקסט ארוך לעמוד של כל חדר
ALTER TABLE areas ADD COLUMN IF NOT EXISTS about TEXT NOT NULL DEFAULT '';

-- גלריית תמונות לכל חדר
CREATE TABLE IF NOT EXISTS area_images (
  id          SERIAL      PRIMARY KEY,
  area_slug   TEXT        NOT NULL REFERENCES areas (slug) ON UPDATE CASCADE ON DELETE CASCADE,
  image_url   TEXT        NOT NULL CHECK (length(trim(image_url)) > 0),
  caption     TEXT        NOT NULL DEFAULT '',
  sort_order  INTEGER     NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS area_images_area_idx ON area_images (area_slug, sort_order, id);
