import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getRecipe, imageSrc } from '@/lib/api';
import { inRoom, toSections } from '@/lib/text';
import HeartButton from '@/components/HeartButton';
import Comments from '@/components/Comments';
import StarRating from '@/components/StarRating';
import KashrutBadge from '@/components/KashrutBadge';
import Pairings from '@/components/Pairings';
import BackToMenu from '@/components/BackToMenu';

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
      <BackToMenu categoryAnchor={recipe.category_id ? `cat-${recipe.category_id}` : null} />

      <div className="recipe-hero">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={imageSrc(recipe.image_url)} alt={recipe.title} />
        <div className="recipe-hero-text">
          <p className="eyebrow">{recipe.category}</p>
          <h1>{recipe.title}</h1>
          {recipe.description ? <p style={{ fontSize: 18 }}>{recipe.description}</p> : null}
          <div className="meta">
            <KashrutBadge value={recipe.kashrut} className="pill" />
            {recipe.yield_text ? <span className="pill">{recipe.yield_text}</span> : null}
            {recipe.prep_minutes ? <span className="pill">{recipe.prep_minutes} דקות</span> : null}
            {recipe.is_chef_selection ? <span className="pill">ספיישל השף</span> : null}
            {recipe.area_slug ? (
              <Link href={`/areas/${recipe.area_slug}`} className="pill pill-link">
                מוגש {inRoom(recipe.area_name_he)}
              </Link>
            ) : null}
          </div>
          <StarRating recipeId={recipe.id} />
          <div>
            <HeartButton recipeId={recipe.id} title={recipe.title} withLabel />
          </div>
        </div>
      </div>

      <div className="recipe-body">
        <section className="ingredients" aria-labelledby="ing-title">
          <h2 id="ing-title">רכיבים</h2>
          {toSections(recipe.ingredients).map((sec, i) => (
            <div key={i} className="recipe-group">
              {sec.title ? <h3 className="recipe-subtitle">{sec.title}</h3> : null}
              {sec.items.length ? (
                <ul>
                  {sec.items.map((item, j) => (
                    <li key={j}>{item}</li>
                  ))}
                </ul>
              ) : null}
            </div>
          ))}
        </section>
        <section className="steps" aria-labelledby="steps-title">
          <h2 id="steps-title">אופן ההכנה</h2>
          {toSections(recipe.steps).map((sec, i) => (
            <div key={i} className="recipe-group">
              {sec.title ? <h3 className="recipe-subtitle">{sec.title}</h3> : null}
              {sec.items.length ? (
                <ol>
                  {sec.items.map((step, j) => (
                    <li key={j}>{step}</li>
                  ))}
                </ol>
              ) : null}
            </div>
          ))}
        </section>
      </div>

      <Pairings recipeId={recipe.id} />

      <Comments recipeId={recipe.id} />
    </article>
  );
}
