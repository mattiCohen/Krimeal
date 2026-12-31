// הקראת מתכונים בקול: משתמש בקולות שמובנים בדפדפן ובמחשב (חינם, בלי שרת).
// בוחר קול נשי בעברית, הכי טבעי שיש במכשיר
export const RATES = [
  { id: 'xslow', label: 'איטי מאוד', rate: 0.6 },
  { id: 'slow', label: 'איטי', rate: 0.8 },
  { id: 'normal', label: 'רגיל', rate: 1 },
  { id: 'fast', label: 'מהיר', rate: 1.25 },
  { id: 'xfast', label: 'מהיר מאוד', rate: 1.5 },
];

export const supported = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

// קודם קולות "טבעיים" נשיים (Hila ב-Edge, קול גוגל בכרום), אחר כך כל קול עברי שאינו גברי
const FEMALE = [/hila.*(natural|online)/i, /google.*(עברית|hebrew)/i, /hila/i, /(carmit|ella|female|נקבה)/i];
const MALE = /(asaf|avri|male|זכר)/i;

export function pickVoice() {
  if (!supported()) return null;
  const voices = window.speechSynthesis.getVoices().filter((v) => /^he|^iw/i.test(v.lang));
  for (const re of FEMALE) {
    const v = voices.find((x) => re.test(x.name));
    if (v) return v;
  }
  return voices.find((v) => !MALE.test(v.name)) || voices[0] || null;
}

// הקולות נטענים לפעמים באיחור
export function voicesReady() {
  if (!supported()) return Promise.resolve();
  if (window.speechSynthesis.getVoices().length) return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => resolve();
    window.speechSynthesis.addEventListener('voiceschanged', done, { once: true });
    setTimeout(done, 1500);
  });
}

// שברים ויחידות נקראים כמו שאומרים אותם
const FRACTIONS = [
  [/\b1\s*\/\s*2\b/g, 'חצי'],
  [/\b1\s*\/\s*4\b/g, 'רבע'],
  [/\b3\s*\/\s*4\b/g, 'שלושת רבעי'],
  [/\b1\s*\/\s*3\b/g, 'שליש'],
  [/\b2\s*\/\s*3\b/g, 'שני שליש'],
  [/\b(\d+)\s*\/\s*(\d+)\b/g, '$1 חלקי $2'],
];
export function speakable(text) {
  let s = String(text || '').replace(/\[\/?(b|i|u)\]/g, '');
  FRACTIONS.forEach(([re, to]) => (s = s.replace(re, to)));
  // "1 1/2" → "1 וחצי"
  s = s.replace(/(\d+)\s+(חצי|רבע|שליש|שני שליש|שלושת רבעי)/g, '$1 ו$2');
  return s
    .replace(/(\d)\s*גר['׳]?(?=[\s.,)]|$)/g, '$1 גרם')
    .replace(/(\d)\s*מ["״]ל/g, '$1 מיליליטר')
    .replace(/(\d)\s*ק["״]ג/g, '$1 קילו')
    .replace(/(^|[\s\d])דק['׳]/g, '$1דקות')
    // "שעה-שעה" → "שעה עד שעה"
    .replace(/([א-ת]{2,})\s*[-–]\s*(?=[א-ת\d])/g, '$1 עד ')
    .replace(/(\d)\s*[-–]\s*(?=\d)/g, '$1 עד ')
    .replace(/(\d)\s*°/g, '$1 מעלות')
    .replace(/[•*_~]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// כרום עוצר משפטים ארוכים באמצע, אז מחלקים לקטעים קצרים
export function chunks(text) {
  const out = [];
  speakable(text)
    .split(/(?<=[.!?:;])\s+|\n+/)
    .forEach((part) => {
      let p = part.trim();
      while (p.length > 180) {
        const cut = p.lastIndexOf(',', 180) > 60 ? p.lastIndexOf(',', 180) + 1 : p.lastIndexOf(' ', 180);
        out.push(p.slice(0, cut).trim());
        p = p.slice(cut).trim();
      }
      if (p) out.push(p);
    });
  return out;
}

// מקריא רשימת קטעים אחד אחרי השני. onPart(i) – איזה קטע נקרא עכשיו
export function speakAll(parts, { rate = 1, from = 0, onPart, onEnd } = {}) {
  if (!supported()) return () => {};
  const synth = window.speechSynthesis;
  synth.cancel();
  const voice = pickVoice();
  let stopped = false;
  const next = (i) => {
    if (stopped) return;
    if (i >= parts.length) {
      onEnd?.();
      return;
    }
    onPart?.(i);
    const u = new SpeechSynthesisUtterance(parts[i]);
    u.lang = voice?.lang || 'he-IL';
    if (voice) u.voice = voice;
    u.rate = rate;
    u.pitch = 1.05;
    u.onend = () => next(i + 1);
    u.onerror = (e) => {
      if (e.error !== 'interrupted' && e.error !== 'canceled') next(i + 1);
    };
    synth.speak(u);
  };
  next(from);
  return () => {
    stopped = true;
    synth.cancel();
  };
}

export function stopSpeaking() {
  if (supported()) window.speechSynthesis.cancel();
}

export function savedRate() {
  try {
    return localStorage.getItem('krimeal-read-rate') || 'normal';
  } catch {
    return 'normal';
  }
}
export function saveRate(id) {
  try {
    localStorage.setItem('krimeal-read-rate', id);
  } catch {
    /* אין גישה לאחסון */
  }
}
