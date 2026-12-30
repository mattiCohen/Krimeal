// "5 שעות", "שעה וחצי", "3/4 שעה", "40 דק'", "לילה במקרר" → מספר דקות משוער, בשביל הסינון בתפריט.
// טווח ("40 דקות עד שעה") נחשב לפי הזמן הארוך. כמה חלקים ("חצי שעה + לילה") מחוברים.
// אם אי אפשר להבין – null (הטקסט עצמו נשמר ומוצג כמו שכתבתם)
const NUM = String.raw`\d+(?:[.,]\d+)?(?:\s*\/\s*\d+)?`;
const UNIT = String.raw`(?:שעות|שעה|דקות|דקה|דק|ימים|יום|min|h)`;
const ONE = [
  String.raw`${NUM}\s*(?:וחצי|ורבע)?\s*${UNIT}`,
  String.raw`(?:שלושת|שלוש)\s*רבעי\s*שעה`,
  String.raw`שעתיים(?:\s*וחצי)?`,
  String.raw`(?:חצי|רבע)\s*שעה`,
  String.raw`שעה(?:\s*(?:וחצי|ורבע))?`,
  'יומיים',
  'לילה',
].join('|');
const SEP = String.raw`\s*(?:עד|-|–|—)\s*`;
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

function toMinutes(text) {
  const s = text.trim();
  if (/^(שלושת|שלוש)\s*רבעי\s*שעה/.test(s)) return 45;
  if (/^שעתיים/.test(s)) return /וחצי/.test(s) ? 150 : 120;
  if (/^חצי\s*שעה/.test(s)) return 30;
  if (/^רבע\s*שעה/.test(s)) return 15;
  if (/^שעה/.test(s)) return 60 + (/וחצי/.test(s) ? 30 : /ורבע/.test(s) ? 15 : 0);
  if (s === 'יומיים') return 2880;
  if (s === 'לילה') return 720;
  const m = s.match(new RegExp(String.raw`^(${NUM})\s*(וחצי|ורבע)?\s*(${UNIT})`));
  if (!m) return 0;
  const value = number(m[1]) + (m[2] === 'וחצי' ? 0.5 : m[2] === 'ורבע' ? 0.25 : 0);
  if (/^(שע|h)/.test(m[3])) return value * 60;
  if (/^(ימים|יום)/.test(m[3])) return value * 1440;
  return value;
}

function parsePrepMinutes(text) {
  if (typeof text !== 'string' || !text.trim()) return null;
  let s = text.replace(/[״"]/g, ' ').replace(/[׳']/g, '');
  let total = 0;
  let found = false;
  const add = (minutes) => {
    total += minutes;
    found = true;
    return ' ';
  };
  s = s.replace(RANGE_SAME_UNIT, (_m, _a, b, unit) => add(toMinutes(`${b} ${unit}`)));
  s = s.replace(RANGE, (_m, a, b) => add(Math.max(toMinutes(a), toMinutes(b))));
  s = s.replace(SINGLE, (match) => add(toMinutes(match)));
  // רק מספר בלי יחידה: דקות (כמו פעם)
  if (!found) {
    const bare = s.match(/^\s*(\d+)\s*$/);
    if (bare) return Number(bare[1]);
  }
  return found ? Math.round(total) : null;
}

module.exports = { parsePrepMinutes };
