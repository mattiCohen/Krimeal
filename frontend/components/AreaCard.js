import Link from 'next/link';
import { imageSrc } from '@/lib/api';

// כרטיס של חדר: בדף הבית ובעמוד מקומות הישיבה
export default function AreaCard({ area, showCounts = false }) {
  return (
    <Link href={`/areas/${area.slug}`} className="area">
      {area.image_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={imageSrc(area.image_url)} alt="" className="photo" />
      ) : (
        <div className="photo">[תמונה של {area.name_he}]</div>
      )}
      <h3>{area.name_he}</h3>
      <p>{area.description}</p>
      {showCounts ? (
        <span className="muted area-counts">
          {area.recipe_count} מנות · {area.image_count} תמונות
        </span>
      ) : null}
      <span className="area-more">לכל הפרטים ←</span>
    </Link>
  );
}
