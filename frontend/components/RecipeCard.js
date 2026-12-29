import Link from 'next/link';
import { imageSrc } from '@/lib/api';
import HeartButton from './HeartButton';
import { Stars } from './StarRating';
import KashrutBadge from './KashrutBadge';
import { isNew } from '@/lib/fresh';

export default function RecipeCard({ recipe }) {
  return (
    <div className="card-wrap">
      <Link href={`/menu/${recipe.id}`} className="recipe-card">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={imageSrc(recipe.image_url)} alt={recipe.title} className="recipe-card-img" loading="lazy" />
        <span className="recipe-card-title">{recipe.title}</span>
        <span className="card-rating">
          <KashrutBadge value={recipe.kashrut} />
          {recipe.rating_count ? (
            <>
              <Stars value={Number(recipe.rating_avg)} size={14} />
              <span>
                {Number(recipe.rating_avg).toFixed(1)} ({recipe.rating_count})
              </span>
            </>
          ) : null}
        </span>
        <span className="recipe-card-desc">{recipe.description || ""}</span>
      </Link>
      {isNew(recipe.created_at) ? <span className="new-ribbon">חדש</span> : null}
      <HeartButton recipeId={recipe.id} title={recipe.title} className="heart-on-card" />
    </div>
  );
}
