-- מתי המשתמש היה באתר לאחרונה (לא רק מתי התחבר: ההתחברות נשמרת 30 יום)
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_seen_at TIMESTAMPTZ;
