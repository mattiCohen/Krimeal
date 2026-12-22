import AreaCard from '@/components/AreaCard';
import SectionTitle from '@/components/SectionTitle';
import { getAreas } from '@/lib/api';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'מקומות ישיבה · KRIMEAL' };

export default async function AreasPage() {
  const areas = await getAreas();

  return (
    <section className="section">
      <div className="container" style={{ padding: 0 }}>
        <SectionTitle
          eyebrow="SEATING"
          title="מקומות הישיבה"
          subtitle="שלוש פינות בבית, ולכל אחת המנות שמתאימות לה. בחרו איפה לשבת."
        />
        <div className="grid">
          {areas.map((area) => (
            <AreaCard key={area.slug} area={area} showCounts />
          ))}
        </div>
      </div>
    </section>
  );
}
