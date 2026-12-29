import { API_URL, imageSrc } from './api';

// צלילי הטיימר. המובנים מנוגנים בדפדפן (בלי קבצים), והם חוזרים עד שלוחצים "כיבוי"
export const SOUNDS = [
  { id: 'bells', label: 'פעמונים עדינים' },
  { id: 'marimba', label: 'מרימבה' },
  { id: 'chime', label: 'צלצול דלת' },
  { id: 'melody', label: 'מנגינה קצרה' },
];

// תווים: [שנייה בתוך הסבב, תדר, משך]
const PATTERNS = {
  bells: { every: 2.4, notes: [[0, 1047, 1.2], [0.25, 1319, 1.2], [0.5, 1568, 1.2], [0.75, 2093, 1.4]], tone: 'bell' },
  marimba: { every: 1.8, notes: [[0, 784, 0.4], [0.18, 988, 0.4], [0.36, 1175, 0.4], [0.54, 988, 0.4], [0.9, 784, 0.5]], tone: 'marimba' },
  chime: { every: 2.2, notes: [[0, 1319, 1.3], [0.55, 1047, 1.6]], tone: 'bell' },
  melody: {
    every: 3.2,
    notes: [[0, 784, 0.3], [0.3, 880, 0.3], [0.6, 988, 0.3], [0.9, 1175, 0.6], [1.6, 988, 0.3], [1.9, 1175, 0.8]],
    tone: 'marimba',
  },
};

function playNote(ctx, out, at, freq, dur, tone) {
  // צליל פעמון: יסוד + הרמוניות שדועכות. מרימבה: קצר ורך
  const partials = tone === 'bell' ? [[1, 1], [2.76, 0.35], [5.4, 0.15]] : [[1, 1], [4, 0.2]];
  partials.forEach(([mult, vol]) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq * mult;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(0.9 * vol, at + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    osc.connect(gain).connect(out);
    osc.start(at);
    osc.stop(at + dur + 0.05);
  });
}

let current = null;

// מתחיל לצלצל. מחזיר פונקציה שעוצרת
export function startAlarm(sound = 'bells') {
  stopAlarm();
  if (!PATTERNS[sound]) {
    // קובץ שמע שהעליתם בניהול
    const audio = new Audio(imageSrc(sound));
    audio.loop = true;
    audio.volume = 1;
    audio.play().catch(() => {
      current = null;
      startAlarm('bells');
    });
    current = { stop: () => audio.pause() };
    return stopAlarm;
  }
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const out = ctx.createGain();
    out.gain.value = 0.7;
    out.connect(ctx.destination);
    const { every, notes, tone } = PATTERNS[sound];
    let next = ctx.currentTime + 0.05;
    const schedule = () => {
      while (next < ctx.currentTime + every * 2) {
        notes.forEach(([t, f, d]) => playNote(ctx, out, next + t, f, d, tone));
        next += every;
      }
    };
    schedule();
    const timer = setInterval(schedule, 500);
    current = {
      stop: () => {
        clearInterval(timer);
        ctx.close().catch(() => {});
      },
    };
  } catch {
    current = null;
  }
  return stopAlarm;
}

export function stopAlarm() {
  if (current) current.stop();
  current = null;
}

// הצליל שנבחר בניהול (נשמר לרגע בזיכרון)
let cached = null;
export async function getTimerSound() {
  if (cached) return cached;
  try {
    const res = await fetch(`${API_URL}/api/settings`);
    const data = await res.json();
    cached = data.timer_sound || 'bells';
  } catch {
    cached = 'bells';
  }
  return cached;
}
