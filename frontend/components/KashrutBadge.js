import { KASHRUT } from '@/lib/kashrut';

// תגית קטנה: בשרי / חלבי / פרווה
export default function KashrutBadge({ value, className = '' }) {
  const k = KASHRUT[value];
  if (!k) return null;
  return <span className={`kosher kosher-${value} ${className}`}>{k.label}</span>;
}
