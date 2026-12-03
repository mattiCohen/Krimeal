import Link from 'next/link';
import { Emblem, Wordmark } from './Logo';

const NAV = [
  { href: '/#kitchen', label: 'The Kitchen' },
  { href: '/#lounge', label: 'The Lounge' },
  { href: '/#terrace', label: 'The Terrace' },
  { href: '/menu', label: 'The Menu' },
  { href: '/chefs-selection', label: "Chef's Selection" },
];

export default function Header() {
  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link href="/" className="brand">
          <Emblem width={44} />
          <Wordmark className="wordmark-sm" />
        </Link>
        <nav aria-label="ניווט ראשי" className="main-nav">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href}>
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
