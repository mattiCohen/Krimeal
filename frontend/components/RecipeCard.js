import Link from 'next/link';
import { imageSrc } from '@/lib/api';

export default function RecipeCard({ recipe }) {
  return (
    <Link href={`/menu/${recipe.id}`} className="recipe-card">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={imageSrc(recipe.image_url)} alt={recipe.title} className="recipe-card-img" loading="lazy" />
      <span className="recipe-card-title">{recipe.title}</span>
      {recipe.description ? <span className="recipe-card-desc">{recipe.description}</span> : null}
    </Link>
  );
}
