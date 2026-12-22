import Link from 'next/link';
import { Emblem, Wordmark } from './Logo';
import SeatingMenu from './SeatingMenu';
import { getAreas } from '@/lib/api';

export default async function Header() {
  const areas = await getAreas();

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link href="/" className="brand" aria-label="KRIMEAL – לדף הבית">
          <Emblem width={44} />
          <Wordmark className="wordmark-sm" />
        </Link>
        <nav aria-label="ניווט ראשי" className="main-nav">
          <SeatingMenu areas={areas.map(({ slug, name_he }) => ({ slug, name_he }))} />
          <Link href="/menu">התפריט</Link>
          <Link href="/chefs-selection">ספיישל השף</Link>
        </nav>
      </div>
    </header>
  );
}
