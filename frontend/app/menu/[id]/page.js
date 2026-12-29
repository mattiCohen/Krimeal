import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getRecipe, imageSrc } from '@/lib/api';
import { inRoom } from '@/lib/text';
import { isNew } from '@/lib/fresh';
import HeartButton from '@/components/HeartButton';
import Comments from '@/components/Comments';
import StarRating from '@/components/StarRating';
import KashrutBadge from '@/components/KashrutBadge';
import Pairings from '@/components/Pairings';
import BackToMenu from '@/components/BackToMenu';
import RecipeTools from '@/components/RecipeTools';
import UserPhotos from '@/components/UserPhotos';
import { ClockIcon } from '@/components/Icons';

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
            {recipe.prep_text ? (
              <span className="pill"><ClockIcon size={16} /> {recipe.prep_text}</span>
            ) : recipe.prep_minutes ? (
              <span className="pill"><ClockIcon size={16} /> {recipe.prep_minutes} דקות</span>
            ) : null}
            {isNew(recipe.created_at) ? <span className="pill new-pill">חדש בתפריט</span> : null}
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

      <RecipeTools recipe={{ id: recipe.id, title: recipe.title, ingredients: recipe.ingredients, steps: recipe.steps }} />

      <Pairings recipeId={recipe.id} />

      <UserPhotos recipeId={recipe.id} />

      <Comments recipeId={recipe.id} />
    </article>
  );
}
