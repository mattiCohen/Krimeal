import { Fragment } from 'react';
import { parseMarkup } from '@/lib/richtext';

const TAG = { b: 'strong', i: 'em', u: 'u' };

function render(nodes) {
  return nodes.map((n, i) => {
    if (n.text !== undefined) return <Fragment key={i}>{n.text}</Fragment>;
    const El = TAG[n.tag];
    return <El key={i}>{render(n.children)}</El>;
  });
}

// מציג תגובה מעוצבת. בונה אלמנטים של React (לא HTML), כך שאי אפשר להכניס קוד
export default function RichText({ text }) {
  return <>{render(parseMarkup(text))}</>;
}
