-- תגובות על מנות. parent_id = תשובה של שף לתגובה
CREATE TABLE IF NOT EXISTS comments (
  id         SERIAL PRIMARY KEY,
  recipe_id  INTEGER     NOT NULL REFERENCES recipes (id) ON DELETE CASCADE,
  user_id    INTEGER     NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  parent_id  INTEGER     REFERENCES comments (id) ON DELETE CASCADE,
  body       TEXT        NOT NULL CHECK (length(trim(body)) BETWEEN 1 AND 1000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS comments_recipe_idx ON comments (recipe_id, created_at);
CREATE INDEX IF NOT EXISTS comments_parent_idx ON comments (parent_id);
