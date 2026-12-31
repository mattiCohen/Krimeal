'use client';

import { useEffect, useRef, useState } from 'react';
import { RATES, chunks, saveRate, savedRate, speakAll, stopSpeaking, supported, voicesReady } from '@/lib/speech';
import Select from './Select';
import { SpeakerIcon } from './Icons';

// כפתור "האזנה" עם בחירת קצב. sections: [{ title, lines: [...] }]
export default function ReadAloud({ sections, label = 'האזנה למתכון', compact = false, autoKey }) {
  const [ok, setOk] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [paused, setPaused] = useState(false);
  const [rate, setRate] = useState('normal');
  const [now, setNow] = useState('');
  const stop = useRef(null);
  const pos = useRef(0);
  const plan = useRef([]);
  // במצב בישול: אחרי שלחצו "הקראת השלב", כל שלב חדש מוקרא לבד עד שלוחצים עצירה
  const auto = useRef(false);
  const first = useRef(true);

  useEffect(() => {
    setOk(supported());
    setRate(savedRate());
    return () => {
      stop.current?.();
      stopSpeaking();
    };
  }, []);

  // במצב בישול: כשעוברים שלב, ההקראה הקודמת נעצרת, ואם ההקראה פעילה – השלב החדש מוקרא לבד
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    stop.current?.();
    pos.current = 0;
    setNow('');
    if (auto.current) {
      start(0);
    } else {
      setPlaying(false);
      setPaused(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoKey]);

  const build = () => {
    const out = [];
    sections.forEach((s) => {
      if (s.title) out.push({ text: s.title, where: s.title });
      s.lines.forEach((l) => chunks(l).forEach((c) => out.push({ text: c, where: s.title || '' })));
    });
    return out;
  };

  async function start(from = 0, rateId = rate) {
    if (compact) auto.current = true;
    await voicesReady();
    plan.current = from ? plan.current : build();
    const r = RATES.find((x) => x.id === rateId)?.rate || 1;
    setPlaying(true);
    setPaused(false);
    stop.current?.();
    stop.current = speakAll(
      plan.current.map((p) => p.text),
      {
        rate: r,
        from,
        onPart: (i) => {
          pos.current = i;
          setNow(plan.current[i]?.where || '');
        },
        onEnd: () => {
          setNow('');
          pos.current = 0;
          // במצב בישול הנגן נשאר פתוח ומחכה לשלב הבא (▶ מקריא שוב את השלב)
          if (compact && auto.current) setPaused(true);
          else setPlaying(false);
        },
      },
    );
  }

  function pause() {
    stop.current?.();
    setPaused(true);
  }
  function end() {
    auto.current = false;
    stop.current?.();
    setPlaying(false);
    setPaused(false);
    pos.current = 0;
    setNow('');
  }
  function changeRate(id) {
    setRate(id);
    saveRate(id);
    if (playing && !paused) start(pos.current, id); // ממשיכים מאותו מקום בקצב החדש
  }

  if (!ok) return null;

  const rateSelect = (
    <Select
      label="קצב ההקראה"
      value={rate}
      onChange={changeRate}
      options={RATES.map((r) => ({ value: r.id, label: r.label }))}
      className="rate-select"
    />
  );

  if (!playing) {
    return (
      <button type="button" className="btn btn-sm" onClick={() => start(0)}>
        <SpeakerIcon size={18} /> {label}
      </button>
    );
  }

  return (
    <div className={compact ? 'player is-compact' : 'player'} role="group" aria-label="הקראה בקול">
      {paused ? (
        <button type="button" className="icon-btn is-primary" onClick={() => start(pos.current)} title="המשך" aria-label="המשך ההקראה">
          ▶
        </button>
      ) : (
        <button type="button" className="icon-btn is-primary" onClick={pause} title="השהיה" aria-label="השהיית ההקראה">
          ❚❚
        </button>
      )}
      <button type="button" className="icon-btn" onClick={end} title="עצירה" aria-label="עצירת ההקראה">
        ■
      </button>
      <span className="player-label">קצב</span>
      {rateSelect}
    </div>
  );
}
