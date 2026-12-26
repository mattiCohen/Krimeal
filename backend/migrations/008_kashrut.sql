-- הפרדה בין בשר לחלב.
-- לכל מקום ישיבה יש אגף: הסלון בשרי, המטבח והמרפסת חלביים.
-- לכל מנה: meat (בשרי) / dairy (חלבי) / parve (פרווה). פרווה מתאימה לשני האגפים.
ALTER TABLE areas ADD COLUMN IF NOT EXISTS kashrut TEXT CHECK (kashrut IN ('meat', 'dairy'));
UPDATE areas SET kashrut = 'meat'  WHERE slug = 'lounge'               AND kashrut IS NULL;
UPDATE areas SET kashrut = 'dairy' WHERE slug IN ('kitchen', 'terrace') AND kashrut IS NULL;

ALTER TABLE recipes ADD COLUMN IF NOT EXISTS kashrut TEXT CHECK (kashrut IN ('meat', 'dairy', 'parve'));
-- מנות קיימות מקבלות את האגף של החדר שלהן. מנות בלי חדר נשארות "לא סומן" עד שתבחרו בניהול
UPDATE recipes r SET kashrut = a.kashrut
FROM areas a
WHERE a.slug = r.area_slug AND r.kashrut IS NULL AND a.kashrut IS NOT NULL;

CREATE INDEX IF NOT EXISTS recipes_kashrut_idx ON recipes (kashrut);
