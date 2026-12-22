-- 001: הטבלאות הבסיסיות ואזורי הישיבה

CREATE TABLE IF NOT EXISTS areas (
  id           SERIAL PRIMARY KEY,
  slug         TEXT        NOT NULL UNIQUE,          -- kitchen | lounge | terrace
  name_en      TEXT        NOT NULL,                 -- The Kitchen
  name_he      TEXT        NOT NULL,                 -- המטבח
  description  TEXT        NOT NULL DEFAULT '',
  image_url    TEXT,
  sort_order   INTEGER     NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS recipes (
  id                 SERIAL PRIMARY KEY,
  title              TEXT        NOT NULL,
  description        TEXT        NOT NULL DEFAULT '',
  category           TEXT        NOT NULL DEFAULT 'מנות עיקריות',
  image_url          TEXT        NOT NULL,           -- כל מנה בתפריט חייבת תמונה
  servings           INTEGER     CHECK (servings IS NULL OR servings > 0),
  prep_minutes       INTEGER     CHECK (prep_minutes IS NULL OR prep_minutes >= 0),
  ingredients        TEXT[]      NOT NULL DEFAULT '{}',
  steps              TEXT[]      NOT NULL DEFAULT '{}',
  is_chef_selection  BOOLEAN     NOT NULL DEFAULT FALSE,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT recipes_title_not_blank CHECK (length(trim(title)) > 0),
  CONSTRAINT recipes_image_not_blank CHECK (length(trim(image_url)) > 0)
);

CREATE INDEX IF NOT EXISTS recipes_category_idx ON recipes (category);
CREATE INDEX IF NOT EXISTS recipes_chef_idx     ON recipes (is_chef_selection) WHERE is_chef_selection;

CREATE OR REPLACE FUNCTION set_updated_at() RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS recipes_updated_at ON recipes;
CREATE TRIGGER recipes_updated_at
  BEFORE UPDATE ON recipes
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- אזורי הישיבה של המסעדה (את התמונות מעדכנים אחר כך דרך עמוד הניהול)
INSERT INTO areas (slug, name_en, name_he, description, sort_order) VALUES
  ('kitchen', 'The Kitchen', 'המטבח',  'המטבח, המקום שבו הקסם מתחיל.', 1),
  ('lounge',  'The Lounge',  'הסלון',  'הסלון, אזור האירוח המרכזי.',   2),
  ('terrace', 'The Terrace', 'המרפסת', 'המרפסת, פינת הישיבה הפתוחה.',  3)
ON CONFLICT (slug) DO NOTHING;
