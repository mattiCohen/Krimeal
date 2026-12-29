-- מנה בלי תמונה (מוצגת עם תמונת ברירת מחדל), ומנה שעוד לא מוצגת לגולשים (טיוטה)
ALTER TABLE recipes ALTER COLUMN image_url DROP NOT NULL;
ALTER TABLE recipes DROP CONSTRAINT IF EXISTS recipes_image_not_blank;
UPDATE recipes SET image_url = NULL WHERE image_url IS NOT NULL AND length(trim(image_url)) = 0;
ALTER TABLE recipes ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT TRUE;
