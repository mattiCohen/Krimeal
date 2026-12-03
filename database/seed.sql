-- אזורי הישיבה של המסעדה (את התמונות מעדכנים אחר כך דרך עמוד הניהול)
INSERT INTO areas (slug, name_en, name_he, description, sort_order) VALUES
  ('kitchen', 'The Kitchen', 'המטבח',  'המטבח, המקום שבו הקסם מתחיל.', 1),
  ('lounge',  'The Lounge',  'הסלון',  'הסלון, אזור האירוח המרכזי.',   2),
  ('terrace', 'The Terrace', 'המרפסת', 'המרפסת, פינת הישיבה הפתוחה.',  3)
ON CONFLICT (slug) DO UPDATE
  SET name_en = EXCLUDED.name_en,
      name_he = EXCLUDED.name_he,
      description = EXCLUDED.description,
      sort_order = EXCLUDED.sort_order;
