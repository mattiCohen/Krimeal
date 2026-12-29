// מנה "חדשה בתפריט": נוספה ב-7 הימים האחרונים,
// ורק אחרי שהאתר נפתח. המנות שהיו כבר בפתיחה הן התפריט הקבוע ולא מסומנות כחדשות
export const NEW_DAYS = 7;
export const SITE_OPENED = Date.parse('2026-12-30T00:00:00+02:00');

export function isNew(createdAt) {
  if (!createdAt) return false;
  const added = new Date(createdAt).getTime();
  return added >= SITE_OPENED && Date.now() - added < NEW_DAYS * 86400000;
}
