import Link from 'next/link';
import { Emblem, Wordmark } from './Logo';

export default function Header() {
  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link href="/" className="brand" aria-label="KRIMEAL – לדף הבית">
          <Emblem width={44} />
          <Wordmark className="wordmark-sm" />
        </Link>
        <nav aria-label="ניווט ראשי" className="main-nav">
          <Link href="/areas">מקומות ישיבה</Link>
          <Link href="/menu">התפריט</Link>
          <Link href="/chefs-selection">ספיישל השף</Link>
        </nav>
      </div>
    </header>
  );
}
