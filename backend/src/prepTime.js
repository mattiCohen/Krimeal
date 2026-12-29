// "5 שעות", "שעה וחצי", "40 דק'", "לילה במקרר" → מספר דקות משוער, בשביל הסינון בתפריט.
// אם אי אפשר להבין – null (הטקסט עצמו נשמר ומוצג כמו שכתבתם)
const WORDS = [
  [/שעתיים/g, 120],
  [/חצי\s*שעה/g, 30],
  [/רבע\s*שעה/g, 15],
  [/(^|[^\d.])שעה\s*וחצי/g, 90],
  [/(^|[^\d.])שעה(?!\s*וחצי)(?![א-ת])/g, 60],
  [/יומיים/g, 2880],
  [/לילה/g, 720],
];

function parsePrepMinutes(text) {
  if (typeof text !== 'string' || !text.trim()) return null;
  let s = text.replace(/[״"׳']/g, ' ');
  let total = 0;
  let found = false;

  // מספר + יחידה: "5 שעות", "1.5 שעות", "2 וחצי שעות", "40 דקות", "3 ימים"
  const re = /(\d+(?:[.,]\d+)?)\s*(וחצי)?\s*(שעות|שעה|ש'|דקות|דקה|דק|ימים|יום|min|h)/g;
  s = s.replace(re, (_, num, half, unit) => {
    let n = Number(num.replace(',', '.')) + (half ? 0.5 : 0);
    if (/^(שעות|שעה|ש|h)/.test(unit)) n *= 60;
    else if (/^(ימים|יום)/.test(unit)) n *= 1440;
    total += n;
    found = true;
    return ' ';
  });
  for (const [pattern, minutes] of WORDS) {
    s = s.replace(pattern, () => {
      total += minutes;
      found = true;
      return ' ';
    });
  }
  // רק מספר בלי יחידה: דקות (כמו פעם)
  if (!found) {
    const bare = s.match(/^\s*(\d+)\s*$/);
    if (bare) return Number(bare[1]);
  }
  return found ? Math.round(total) : null;
}

module.exports = { parsePrepMinutes };
