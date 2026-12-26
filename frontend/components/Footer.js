import Link from 'next/link';
import { Wordmark } from './Logo';

export default function Footer() {
  return (
    <footer className="site-footer">
      <Wordmark className="wordmark-xs" />
      <span className="latin slogan-sm">Moti. Mati. Meal.</span>
      <span className="muted">הכתובת: תלמוד בבלי 38, בית שמש</span>
      <Link href="/privacy" className="footer-admin">
        מדיניות פרטיות
      </Link>
    </footer>
  );
}
