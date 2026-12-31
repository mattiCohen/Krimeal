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

  useEffect(() => {
    setOk(supported());
    setRate(savedRate());
    return () => {
      stop.current?.();
      stopSpeaking();
    };
  }, []);

  // במצב בישול: כשעוברים שלב, ההקראה הקודמת נעצרת
  useEffect(() => {
    stop.current?.();
    setPlaying(false);
    setPaused(false);
    pos.current = 0;
    setNow('');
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
          setPlaying(false);
          setNow('');
          pos.current = 0;
        },
      },
    );
  }

  function pause() {
    stop.current?.();
    setPaused(true);
  }
  function end() {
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
