-- "הולך טוב עם" שנבחר ידנית בניהול. אם למנה אין בחירה – האתר בוחר אוטומטית
CREATE TABLE IF NOT EXISTS recipe_pairings (
  recipe_id  INTEGER NOT NULL REFERENCES recipes (id) ON DELETE CASCADE,
  paired_id  INTEGER NOT NULL REFERENCES recipes (id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (recipe_id, paired_id),
  CHECK (recipe_id <> paired_id)
);
