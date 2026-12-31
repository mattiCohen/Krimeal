// הופך מתכון לטקסט להקראה טבעית: שברים, יחידות וטווחים נקראים כמו שאומרים אותם
const { scaleLine } = require('./scale');

const FRACTIONS = [
  [/\b1\s*\/\s*2\b/g, 'חצי'],
  [/\b1\s*\/\s*4\b/g, 'רבע'],
  [/\b3\s*\/\s*4\b/g, 'שלושת רבעי'],
  [/\b1\s*\/\s*3\b/g, 'שליש'],
  [/\b2\s*\/\s*3\b/g, 'שני שליש'],
  [/\b(\d+)\s*\/\s*(\d+)\b/g, '$1 חלקי $2'],
];

function speakable(text) {
  let s = String(text || '').replace(/\[\/?(b|i|u)\]/g, '');
  FRACTIONS.forEach(([re, to]) => (s = s.replace(re, to)));
  s = s.replace(/(\d+)\s+(חצי|רבע|שליש|שני שליש|שלושת רבעי)/g, '$1 ו$2');
  return s
    .replace(/(\d)\s*גר['׳]?(?=[\s.,)]|$)/g, '$1 גרם')
    .replace(/(\d)\s*מ["״]ל/g, '$1 מיליליטר')
    .replace(/(\d)\s*ק["״]ג/g, '$1 קילו')
    .replace(/(^|[\s\d])דק['׳]/g, '$1דקות')
    .replace(/([א-ת]{2,})\s*[-–]\s*(?=[א-ת\d])/g, '$1 עד ')
    .replace(/(\d)\s*[-–]\s*(?=\d)/g, '$1 עד ')
    .replace(/(\d)\s*°/g, '$1 מעלות')
    .replace(/[•*_~]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const isSubheading = (line) => /[:：]\s*$/.test(String(line).trim());
function toSections(lines = []) {
  const sections = [];
  let current = { title: null, items: [] };
  for (const raw of lines) {
    const line = String(raw).trim();
    if (!line) continue;
    if (isSubheading(line)) {
      if (current.title || current.items.length) sections.push(current);
      current = { title: line.replace(/[:：]\s*$/, ''), items: [] };
    } else current.items.push(line);
  }
  if (current.title || current.items.length) sections.push(current);
  return sections;
}

// מחזיר רשימת קטעים (משפטים/שורות). בין קטעים תהיה הפסקה קצרה
// part: 'all' | 'ingredients' | 'step:3'
function recipeParts(recipe, part = 'all', factor = 1) {
  const ingredients = (recipe.ingredients || []).map((l) => scaleLine(l, factor));
  const steps = toSections(recipe.steps || []).flatMap((s) => s.items);
  const out = [];
  const ingParts = () =>
    toSections(ingredients).forEach((sec, i) => {
      if (i === 0) out.push(sec.title ? `רכיבים. ${sec.title}.` : 'רכיבים.');
      else if (sec.title) out.push(`${sec.title}.`);
      sec.items.forEach((l) => out.push(l));
    });
  if (part === 'ingredients') {
    ingParts();
  } else if (part.startsWith('step:')) {
    const n = Number(part.slice(5));
    if (steps[n]) out.push(`שלב ${n + 1}.`, steps[n]);
  } else {
    out.push(`${recipe.title}.`);
    if (recipe.description) out.push(recipe.description);
    ingParts();
    toSections(recipe.steps || []).forEach((sec, i) => {
      if (i === 0) out.push(sec.title ? `אופן ההכנה. ${sec.title}.` : 'אופן ההכנה.');
      else if (sec.title) out.push(`${sec.title}.`);
      sec.items.forEach((t, j) => out.push(`שלב ${j + 1}. ${t}`));
    });
  }
  return out.map(speakable).filter(Boolean);
}

module.exports = { speakable, recipeParts };
