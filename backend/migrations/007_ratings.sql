-- דירוג בכוכבים: כל משתמש נותן למנה בין 1 ל-5 כוכבים (ויכול לשנות)
CREATE TABLE IF NOT EXISTS ratings (
  user_id    INTEGER     NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  recipe_id  INTEGER     NOT NULL REFERENCES recipes (id) ON DELETE CASCADE,
  stars      SMALLINT    NOT NULL CHECK (stars BETWEEN 1 AND 5),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, recipe_id)
);

CREATE INDEX IF NOT EXISTS ratings_recipe_idx ON ratings (recipe_id);
