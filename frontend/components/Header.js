import Link from 'next/link';
import { Emblem, Wordmark } from './Logo';
import UserMenu from './UserMenu';
import ShoppingLink from './ShoppingLink';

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
          <Link href="/collections">תפריטים מיוחדים</Link>
        </nav>
        <span className="header-tools">
          <ShoppingLink />
          <UserMenu />
        </span>
      </div>
    </header>
  );
}
