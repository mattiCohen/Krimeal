import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getRecipe, imageSrc } from '@/lib/api';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { id } = await params;
  const recipe = await getRecipe(id);
  return { title: recipe ? `${recipe.title} · KRIMEAL` : 'KRIMEAL' };
}

export default async function RecipePage({ params }) {
  const { id } = await params;
  const recipe = await getRecipe(id);
  if (!recipe) notFound();

  return (
    <article className="recipe-page">
      <Link href="/menu" className="back-link">
        → חזרה לתפריט
      </Link>

      <div className="recipe-hero">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={imageSrc(recipe.image_url)} alt={recipe.title} />
        <div className="recipe-hero-text">
          <p className="eyebrow">{recipe.category}</p>
          <h1>{recipe.title}</h1>
          {recipe.description ? <p style={{ fontSize: 18 }}>{recipe.description}</p> : null}
          <div className="meta">
            {recipe.servings ? <span className="pill">{recipe.servings} מנות</span> : null}
            {recipe.prep_minutes ? <span className="pill">{recipe.prep_minutes} דקות</span> : null}
            {recipe.is_chef_selection ? <span className="pill">ספיישל השף</span> : null}
            {recipe.area_slug ? (
              <Link href={`/areas/${recipe.area_slug}`} className="pill pill-link">
                מוגש ב{recipe.area_name_he}
              </Link>
            ) : null}
          </div>
        </div>
      </div>

      <div className="recipe-body">
        <section className="ingredients" aria-labelledby="ing-title">
          <h2 id="ing-title">רכיבים</h2>
          <ul>
            {recipe.ingredients.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </section>
        <section className="steps" aria-labelledby="steps-title">
          <h2 id="steps-title">אופן ההכנה</h2>
          <ol>
            {recipe.steps.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
        </section>
      </div>
    </article>
  );
}
