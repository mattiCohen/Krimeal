'use client';

import { useEffect, useState } from 'react';
import { API_URL } from '@/lib/api';
import { SOUNDS, startAlarm, stopAlarm } from '@/lib/alarm';

// בניהול: איזה צליל מצלצל כשטיימר במצב בישול נגמר
export default function SettingsPanel({ api, token, onMessage }) {
  const [sound, setSound] = useState(null);
  const [playing, setPlaying] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api('/api/settings')
      .then((d) => setSound(d.timer_sound))
      .catch((err) => onMessage({ type: 'error', text: err.message }));
    return () => stopAlarm();
  }, [api, onMessage]);

  const isCustom = sound && !SOUNDS.some((s) => s.id === sound);

  function preview(id) {
    if (playing === id) {
      stopAlarm();
      setPlaying('');
      return;
    }
    startAlarm(id);
    setPlaying(id);
  }

  async function save(id, text = 'צליל הטיימר נשמר') {
    setBusy(true);
    try {
      const d = await api('/api/settings', { method: 'PUT', body: JSON.stringify({ timer_sound: id }) });
      setSound(d.timer_sound);
      onMessage({ type: 'ok', text });
    } catch (err) {
      onMessage({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function upload(file) {
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      onMessage({ type: 'error', text: 'הקובץ גדול מ-4MB. בחרו קטע קצר יותר של השיר' });
      return;
    }
    setBusy(true);
    try {
      const type = file.type || 'audio/mpeg';
      const { uploadUrl, publicUrl } = await api('/api/uploads/presign', { method: 'POST', body: JSON.stringify({ contentType: type }) });
      const put = await fetch(`${API_URL}${uploadUrl}`, {
        method: 'PUT',
        headers: { 'Content-Type': type, Authorization: `Bearer ${token}` },
        body: file,
      });
      const data = await put.json().catch(() => ({}));
      if (!put.ok) throw new Error(data.error || (put.status === 413 ? 'הקובץ גדול מדי' : 'העלאת הקובץ נכשלה'));
      await save(data.publicUrl || publicUrl, 'השיר הועלה ונבחר לטיימר');
    } catch (err) {
      onMessage({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  }

  if (sound === null) return <div className="panel"><p className="muted">טוען…</p></div>;

  return (
    <div className="panel">
      <h2 style={{ fontSize: 24 }}>צליל הטיימר</h2>
      <p className="muted hint">
        כשטיימר במצב בישול נגמר, הצליל חוזר שוב ושוב עד שלוחצים &quot;כיבוי&quot;. אפשר לשמוע כל צליל לפני שבוחרים.
      </p>
      <ul className="sound-list">
        {SOUNDS.map((s) => (
          <li key={s.id} className={sound === s.id ? 'is-on' : ''}>
            <label className="check">
              <input type="radio" name="timer-sound" checked={sound === s.id} disabled={busy} onChange={() => save(s.id)} />
              <span>{s.label}</span>
            </label>
            <button type="button" className="btn btn-sm" onClick={() => preview(s.id)}>
              {playing === s.id ? 'עצירה' : 'השמעה'}
            </button>
          </li>
        ))}
        {isCustom ? (
          <li className="is-on">
            <label className="check">
              <input type="radio" name="timer-sound" checked readOnly />
              <span>השיר שהעליתם</span>
            </label>
            <button type="button" className="btn btn-sm" onClick={() => preview(sound)}>
              {playing === sound ? 'עצירה' : 'השמעה'}
            </button>
          </li>
        ) : null}
      </ul>
      <div className="field">
        <span>או שיר משלכם (MP3, WAV, OGG או M4A, עד 4MB)</span>
        <input
          type="file"
          accept="audio/mpeg,audio/mp3,audio/wav,audio/ogg,audio/mp4,audio/x-m4a,.mp3,.wav,.ogg,.m4a"
          disabled={busy}
          aria-label="העלאת שיר לטיימר"
          onChange={(e) => {
            upload(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
      </div>
    </div>
  );
}
