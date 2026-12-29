// עיצוב בתגובות: מודגש, נטוי וקו תחתון.
// נשמר כטקסט עם תגיות פשוטות: [b]…[/b] [i]…[/i] [u]…[/u] (לא HTML), כך שאי אפשר להכניס קוד
const TAGS = { b: 'b', strong: 'b', i: 'i', em: 'i', u: 'u' };

// מהעורך (DOM) לטקסט שנשמר
export function domToMarkup(root) {
  let out = '';
  const walk = (node, inherited) => {
    node.childNodes.forEach((child) => {
      if (child.nodeType === 3) {
        out += child.nodeValue.replace(/\u00a0/g, ' ').replace(/\[(\/?)(b|i|u)\]/gi, '($1$2)');
        return;
      }
      if (child.nodeType !== 1) return;
      const name = child.nodeName.toLowerCase();
      if (name === 'br') {
        out += '\n';
        return;
      }
      const block = name === 'div' || name === 'p';
      if (block && out && !out.endsWith('\n')) out += '\n';
      // גם עיצוב שהדפדפן כתב כ-style
      const st = child.style || {};
      const wanted = new Set();
      if (TAGS[name]) wanted.add(TAGS[name]);
      if (st.fontWeight === 'bold' || Number(st.fontWeight) >= 600) wanted.add('b');
      if (st.fontStyle === 'italic') wanted.add('i');
      if ((st.textDecoration || st.textDecorationLine || '').includes('underline')) wanted.add('u');
      const opened = [...wanted].filter((t) => !inherited.has(t));
      opened.forEach((t) => (out += `[${t}]`));
      walk(child, new Set([...inherited, ...opened]));
      [...opened].reverse().forEach((t) => (out += `[/${t}]`));
    });
  };
  walk(root, new Set());
  return out
    .replace(/\[(b|i|u)\]\[\/\1\]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// מהטקסט שנשמר לעורך (בעריכת תגובה)
export function markupToHtml(text) {
  return escapeHtml(legacyToTags(String(text || '')))
    .replace(/\[(\/?)(b|i|u)\]/g, '<$1$2>')
    .replace(/\n/g, '<br>');
}

// תגובות ישנות נכתבו כ-*מודגש* _נטוי_ ~קו~ – ממירים אותן
export function legacyToTags(text) {
  return text
    .replace(/\*([^*\n]+)\*/g, '[b]$1[/b]')
    .replace(/(^|\s)_([^_\n]+)_(?=\s|$)/g, '$1[i]$2[/i]')
    .replace(/~([^~\n]+)~/g, '$1');
}

// מהטקסט שנשמר לעץ: [{ text } | { tag, children }]
export function parseMarkup(text) {
  const root = { children: [] };
  const stack = [root];
  const re = /\[(\/?)(b|i|u)\]/g;
  const src = legacyToTags(String(text || ''));
  let last = 0;
  let m;
  while ((m = re.exec(src))) {
    if (m.index > last) stack[stack.length - 1].children.push({ text: src.slice(last, m.index) });
    last = re.lastIndex;
    if (!m[1]) {
      const node = { tag: m[2], children: [] };
      stack[stack.length - 1].children.push(node);
      stack.push(node);
    } else if (stack.length > 1 && stack[stack.length - 1].tag === m[2]) {
      stack.pop();
    }
  }
  if (last < src.length) stack[stack.length - 1].children.push({ text: src.slice(last) });
  return root.children;
}

export function plainText(text) {
  return legacyToTags(String(text || '')).replace(/\[\/?(b|i|u)\]/g, '');
}
