-- מתי השף ראה לאחרונה את התגובות והדירוגים החדשים (להתראה בניהול)
ALTER TABLE users ADD COLUMN IF NOT EXISTS activity_seen_at TIMESTAMPTZ NOT NULL DEFAULT now();
