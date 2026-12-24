-- במקום "מספר מנות" (מספר בלבד): טקסט חופשי לכמות, למשל "תבנית עגולה 24 ס"מ" או "כ-30 כדורים"
ALTER TABLE recipes ADD COLUMN IF NOT EXISTS yield_text TEXT NOT NULL DEFAULT '';

-- מנות שכבר הוזן להן מספר מנות מקבלות אותו כטקסט
UPDATE recipes
   SET yield_text = servings || ' מנות'
 WHERE servings IS NOT NULL AND yield_text = '';
