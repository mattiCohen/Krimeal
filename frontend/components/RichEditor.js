'use client';

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { domToMarkup, markupToHtml } from '@/lib/richtext';
import { SmileIcon } from './Icons';

const EMOJIS = ['😋', '😍', '👍', '❤️', '😂', '👏', '🙏', '🔥', '🎉', '😊', '🤤', '👨‍🍳'];
const FORMATS = [
  { cmd: 'bold', label: 'B', title: 'מודגש (Ctrl+B)', style: { fontWeight: 800 } },
  { cmd: 'italic', label: 'I', title: 'נטוי (Ctrl+I)', style: { fontStyle: 'italic', fontFamily: 'Georgia, serif' } },
  { cmd: 'underline', label: 'U', title: 'קו תחתון (Ctrl+U)', style: { textDecoration: 'underline' } },
];

// תיבת כתיבה שמציגה את העיצוב עצמו (מודגש נראה מודגש), כמו בצ'אט
const RichEditor = forwardRef(function RichEditor({ initial = '', placeholder, autoFocus, onChange }, ref) {
  const box = useRef(null);
  const saved = useRef(null);
  const [active, setActive] = useState({});
  const [showEmoji, setShowEmoji] = useState(false);
  const [empty, setEmpty] = useState(!initial);

  useImperativeHandle(ref, () => ({
    clear() {
      if (box.current) box.current.innerHTML = '';
      setEmpty(true);
      onChange?.('');
    },
  }));

  useEffect(() => {
    if (!box.current) return;
    box.current.innerHTML = markupToHtml(initial);
    if (autoFocus) box.current.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // אילו כפתורים פעילים לפי מקום הסמן
  useEffect(() => {
    const update = () => {
      const sel = document.getSelection();
      if (!box.current || !sel?.anchorNode || !box.current.contains(sel.anchorNode)) return;
      saved.current = sel.rangeCount ? sel.getRangeAt(0).cloneRange() : null;
      setActive(Object.fromEntries(FORMATS.map((f) => [f.cmd, document.queryCommandState(f.cmd)])));
    };
    document.addEventListener('selectionchange', update);
    return () => document.removeEventListener('selectionchange', update);
  }, []);

  const changed = () => {
    const markup = domToMarkup(box.current);
    setEmpty(!box.current.textContent.trim());
    onChange?.(markup);
  };

  const restore = () => {
    box.current.focus();
    const sel = document.getSelection();
    if (saved.current && sel) {
      sel.removeAllRanges();
      sel.addRange(saved.current);
    }
  };

  const apply = (cmd, value) => {
    restore();
    document.execCommand(cmd, false, value);
    changed();
    setActive(Object.fromEntries(FORMATS.map((f) => [f.cmd, document.queryCommandState(f.cmd)])));
  };

  return (
    <div className="rich-editor">
      <div className="format-bar" role="toolbar" aria-label="עיצוב הטקסט">
        {FORMATS.map((f) => (
          <button
            key={f.cmd}
            type="button"
            className={active[f.cmd] ? 'fmt-btn is-on' : 'fmt-btn'}
            title={f.title}
            aria-label={f.title}
            aria-pressed={Boolean(active[f.cmd])}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => apply(f.cmd)}
          >
            <span style={f.style}>{f.label}</span>
          </button>
        ))}
        <span className="fmt-sep" aria-hidden="true" />
        <span className="emoji-wrap">
          <button
            type="button"
            className="fmt-btn"
            title="אימוג'י"
            aria-label="הוספת אימוג'י"
            aria-expanded={showEmoji}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setShowEmoji((v) => !v)}
          >
            <SmileIcon size={20} />
          </button>
          {showEmoji ? (
            <span className="emoji-pick">
              {EMOJIS.map((em) => (
                <button
                  key={em}
                  type="button"
                  aria-label={em}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    apply('insertText', em);
                    setShowEmoji(false);
                  }}
                >
                  {em}
                </button>
              ))}
            </span>
          ) : null}
        </span>
      </div>
      <div
        ref={box}
        className={empty ? 'rich-box is-empty' : 'rich-box'}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label={placeholder}
        data-placeholder={placeholder}
        onInput={changed}
        onPaste={(e) => {
          // הדבקה כטקסט רגיל, בלי עיצוב זר
          e.preventDefault();
          document.execCommand('insertText', false, e.clipboardData.getData('text/plain'));
        }}
      />
    </div>
  );
});

export default RichEditor;
