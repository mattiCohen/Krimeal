// עותק של frontend/lib/scale.js לשרת (בשביל הקראת מתכון בכמות שנבחרה)
// שינוי כמויות במתכון: "2 כוסות" × 1.5 → "3 כוסות", "1/2 כפית" × 2 → "1 כפית"
const UNICODE = { '½': 0.5, '⅓': 1 / 3, '⅔': 2 / 3, '¼': 0.25, '¾': 0.75, '⅛': 0.125 };
const NICE = [
  [0, ''],
  [0.125, '1/8'],
  [0.25, '1/4'],
  [1 / 3, '1/3'],
  [0.5, '1/2'],
  [2 / 3, '2/3'],
  [0.75, '3/4'],
];

// מספר יפה לקריאה: 1.5 → "1 1/2", 0.333 → "1/3", 2.4 → "2.4"
function formatAmount(n) {
  if (n >= 20) return String(Math.round(n));
  const whole = Math.floor(n + 1e-9);
  const frac = n - whole;
  const near = NICE.find(([v]) => Math.abs(v - frac) < 0.04);
  if (near) {
    if (!near[1]) return String(whole);
    return whole ? `${whole} ${near[1]}` : near[1];
  }
  if (Math.abs(1 - frac) < 0.04) return String(whole + 1);
  return String(Math.round(n * 10) / 10);
}

// כל המספרים בשורה: "1 1/2", "1/2", "1.5", "½", "2" (טווח "2-3" – כל צד בנפרד)
const NUMBER = /(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:[.,]\d+)?|[½⅓⅔¼¾⅛])/g;

function toNumber(token) {
  if (UNICODE[token] !== undefined) return UNICODE[token];
  const mixed = token.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (mixed) return Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3]);
  const frac = token.match(/^(\d+)\/(\d+)$/);
  if (frac) return Number(frac[1]) / Number(frac[2]);
  return Number(token.replace(',', '.'));
}

// שורה שמתחילה ביחידה בלי מספר ("כפית חרדל") = 1 מהיחידה
const UNIT_FIRST = /^(כוס|כפית|כף|חבילה|חבילת|שקית|קופסה|קופסת|מיכל|ליטר|קילו|ביצה|גביע)(\s|$)/;

function scaleLine(line, factor) {
  if (factor === 1) return line;
  NUMBER.lastIndex = 0;
  if (!NUMBER.test(line) && UNIT_FIRST.test(line.trim())) {
    NUMBER.lastIndex = 0;
    return `${formatAmount(factor)} ${line.trim()}`;
  }
  NUMBER.lastIndex = 0;
  return line.replace(NUMBER, (token) => {
    const n = toNumber(token);
    return Number.isFinite(n) && n > 0 ? formatAmount(n * factor) : token;
  });
}

module.exports = { formatAmount, scaleLine };
