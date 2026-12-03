import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="section" style={{ textAlign: 'center' }}>
      <h1 style={{ fontSize: 36, marginBottom: 16 }}>המנה הזו לא בתפריט</h1>
      <Link href="/menu" className="btn">
        חזרה לתפריט
      </Link>
    </section>
  );
}
