// מוצא זמנים בתוך שלב במתכון, בשביל כפתורי טיימר במצב בישול:
// "אופים 25 דקות" → 25, "מתפיחים שעה וחצי" → 90
const PATTERNS = [
  [/(\d+(?:[.,]\d+)?)\s*(וחצי)?\s*(שעות|שעה)/g, (n, half) => (Number(n.replace(',', '.')) + (half ? 0.5 : 0)) * 60],
  [/(\d+)\s*(?:עד|-|–)\s*(\d+)\s*(דקות|דק)/g, (a, b) => Number(b)],
  [/(\d+)\s*(דקות|דקה|דק)/g, (n) => Number(n)],
  [/שעתיים/g, () => 120],
  [/חצי\s*שעה/g, () => 30],
  [/רבע\s*שעה/g, () => 15],
  [/שעה\s*וחצי/g, () => 90],
];

export function findTimers(text) {
  let s = String(text);
  const found = [];
  for (const [re, toMin] of PATTERNS) {
    s = s.replace(re, (match, a, b) => {
      const minutes = toMin(a, b);
      if (minutes > 0 && minutes <= 24 * 60) found.push({ label: match.trim(), minutes });
      return ' '.repeat(match.length);
    });
  }
  return found;
}

export function formatClock(totalSeconds) {
  const s = Math.max(0, Math.round(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
}
