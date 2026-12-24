// "ב" + שם החדר, בלי ה' הידיעה: המרפסת → במרפסת, הסלון → בסלון
export function inRoom(nameHe = '') {
  const name = nameHe.trim();
  return `ב${name.startsWith('ה') ? name.slice(1) : name}`;
}

// "ל" + שם החדר: המרפסת → למרפסת
export function toRoom(nameHe = '') {
  const name = nameHe.trim();
  return `ל${name.startsWith('ה') ? name.slice(1) : name}`;
}

// שורה שמסתיימת בנקודתיים היא כותרת משנה, למשל "לבסיס:" או "טיפים:"
export function isSubheading(line) {
  return /[:：]\s*$/.test(line.trim());
}

// מחלק רשימה של שורות לקבוצות: [{ title, items }]
export function toSections(lines = []) {
  const sections = [];
  let current = { title: null, items: [] };
  for (const raw of lines) {
    const line = String(raw).trim();
    if (!line) continue;
    if (isSubheading(line)) {
      if (current.title || current.items.length) sections.push(current);
      current = { title: line.replace(/[:：]\s*$/, ''), items: [] };
    } else {
      current.items.push(line);
    }
  }
  if (current.title || current.items.length) sections.push(current);
  return sections;
}
