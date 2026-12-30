// מוצא זמנים בתוך שלב במתכון, בשביל כפתורי טיימר במצב בישול:
// "אופים 25 דקות" → 25, "מתפיחים שעה וחצי" → 90, "3/4 שעה" → 45, "שלושת רבעי שעה" → 45
const NUM = String.raw`\d+(?:[.,]\d+)?(?:\s*\/\s*\d+)?`;
const UNIT = String.raw`(?:שעות|שעה|דקות|דקה|דק['׳]?)`;
const ONE = [
  String.raw`${NUM}\s*(?:וחצי|ורבע)?\s*${UNIT}`,
  String.raw`(?:שלושת|שלוש)\s*רבעי\s*שעה`,
  String.raw`שעתיים(?:\s*וחצי)?`,
  String.raw`(?:חצי|רבע)\s*שעה`,
  String.raw`שעה(?:\s*(?:וחצי|ורבע))?`,
].join('|');
const SEP = String.raw`\s*(?:עד|-|–|—)\s*`;
// טווח: "10-15 דקות", "3/4 שעה-שעה", "40 דקות עד שעה". הטיימר נקבע לזמן הקצר (בודקים, ואפשר להוסיף)
const RANGE_SAME_UNIT = new RegExp(String.raw`(${NUM})${SEP}(${NUM})\s*(${UNIT})`, 'g');
const RANGE = new RegExp(String.raw`(${ONE})${SEP}(${ONE})`, 'g');
const SINGLE = new RegExp(ONE, 'g');

function number(text) {
  const t = text.replace(',', '.').replace(/\s+/g, '');
  if (t.includes('/')) {
    const [a, b] = t.split('/').map(Number);
    return b ? a / b : 0;
  }
  return Number(t);
}

// "3/4 שעה" → 45
export function toMinutes(text) {
  const s = text.trim();
  if (/^(שלושת|שלוש)\s*רבעי\s*שעה/.test(s)) return 45;
  if (/^שעתיים/.test(s)) return /וחצי/.test(s) ? 150 : 120;
  if (/^חצי\s*שעה/.test(s)) return 30;
  if (/^רבע\s*שעה/.test(s)) return 15;
  if (/^שעה/.test(s)) return 60 + (/וחצי/.test(s) ? 30 : /ורבע/.test(s) ? 15 : 0);
  const m = s.match(new RegExp(String.raw`^(${NUM})\s*(וחצי|ורבע)?\s*(${UNIT})`));
  if (!m) return 0;
  const extra = m[2] === 'וחצי' ? 0.5 : m[2] === 'ורבע' ? 0.25 : 0;
  const value = number(m[1]) + extra;
  return /שע/.test(m[3]) ? value * 60 : value;
}

export function findTimers(text) {
  let s = String(text);
  const found = [];
  const take = (match, minutes) => {
    const rounded = Math.round(minutes);
    if (rounded > 0 && rounded <= 24 * 60) found.push({ label: match.trim(), minutes: rounded });
    return ' '.repeat(match.length);
  };
  s = s.replace(RANGE_SAME_UNIT, (match, a, _b, unit) => take(match, toMinutes(`${a} ${unit}`)));
  s = s.replace(RANGE, (match, a) => take(match, toMinutes(a)));
  s = s.replace(SINGLE, (match) => take(match, toMinutes(match)));
  return found;
}

export function formatClock(totalSeconds) {
  const s = Math.max(0, Math.round(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
}
