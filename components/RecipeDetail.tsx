import React, { useState, useEffect } from 'react';
import { Recipe } from '../types';
import { Clock, Wallet, ArrowLeft, Heart, Utensils } from 'lucide-react';
import { getRecipeImageUrlAsync, getRecipeImageUrl, getLocalImageUrl } from '../services/imageService';

interface RecipeDetailProps {
  recipe: Recipe;
  onBack: () => void;
  isSeniorMode: boolean;
}

const RecipeDetail: React.FC<RecipeDetailProps> = ({ recipe, onBack, isSeniorMode }) => {
  const textSize = isSeniorMode ? 'text-xl' : 'text-base';
  const [imageUrl, setImageUrl] = useState<string>('');
  const [imageLoading, setImageLoading] = useState(true);

  useEffect(() => {
    // image_pathが直接指定されている場合はそれを使用
    if (recipe.image_path) {
      if (import.meta.env.DEV) {
        console.log(`[RecipeDetail] Using image_path: "${recipe.image_path}" for recipe: "${recipe.name}"`);
      }
      setImageUrl(recipe.image_path);
      setImageLoading(false);
      return;
    }
    
    if (import.meta.env.DEV) {
      console.log(`[RecipeDetail] No image_path found for recipe: "${recipe.name}", imageKey: "${recipe.imageKey}"`);
    }

    const loadImage = async () => {
      setImageLoading(true);
      try {
        // ローカル画像を優先、なければUnsplash APIから画像を取得
        const url = await getRecipeImageUrlAsync(
          recipe.name,
          recipe.cuisineType,
          800,
          600,
          recipe.imageKeyword,
          recipe.imageKey
        );
        setImageUrl(url);
      } catch (error) {
        console.error('Error loading image:', error);
        // エラー時はフォールバック画像を使用
        const fallbackUrl = getLocalImageUrl(recipe.name, recipe.imageKey) || 
          getRecipeImageUrl(recipe.name, recipe.cuisineType, 800, 600, recipe.imageKeyword);
        setImageUrl(fallbackUrl);
      } finally {
        setImageLoading(false);
      }
    };

    loadImage();
  }, [recipe.name, recipe.cuisineType, recipe.imageKeyword, recipe.imageKey, recipe.image_path]);
  
  return (
    <div className="bg-white min-h-full pb-10 animate-fade-in">
      {/* シンプルなヘッダー */}
      <div className="sticky top-0 z-10 bg-white border-b border-stone-100">
        <div className="flex items-center justify-between px-4 py-3">
          <button 
            onClick={onBack}
            className="p-2 rounded-full hover:bg-stone-100 text-stone-700"
          >
            <ArrowLeft size={24} />
          </button>
          <div className="flex flex-col items-center">
            <span className="text-xs text-stone-400 tracking-wide">レシピ詳細</span>
            <span className="text-sm font-semibold text-stone-700 line-clamp-1 max-w-[220px]">
              {recipe.name}
            </span>
          </div>
          <button 
            className="p-2 rounded-full hover:bg-pink-50 text-pink-500"
          >
            <Heart size={22} />
          </button>
        </div>
      </div>

      {/* 料理画像 */}
      <div className="w-full h-64 bg-stone-100 relative overflow-hidden">
        {imageLoading && !recipe.image_path ? (
          <div className="w-full h-full flex items-center justify-center">
            <div className="animate-pulse text-stone-400">画像を読み込み中...</div>
          </div>
        ) : (recipe.image_path || imageUrl) ? (
          <img 
            src={recipe.image_path || imageUrl} 
            alt={recipe.name}
            className="w-full h-full object-cover"
            onError={(e) => {
              // 画像読み込みエラー時はフォールバック画像を使用
              const target = e.target as HTMLImageElement;
              const currentSrc = recipe.image_path || imageUrl;
              console.error(`[RecipeDetail] Image load error for: "${currentSrc}"`);
              
              const fallbackUrl = getLocalImageUrl(recipe.name, recipe.imageKey) || 
                getRecipeImageUrl(recipe.name, recipe.cuisineType, 800, 600, recipe.imageKeyword);
              
              if (fallbackUrl && fallbackUrl !== currentSrc) {
                console.log(`[RecipeDetail] Trying fallback URL: "${fallbackUrl}"`);
                target.src = fallbackUrl;
              } else {
                console.error(`[RecipeDetail] No fallback available for: "${currentSrc}"`);
              }
            }}
            onLoad={() => {
              if (import.meta.env.DEV) {
                console.log(`✓ RecipeDetail image loaded: ${recipe.image_path || imageUrl}`);
              }
            }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <div className="text-stone-400">画像がありません</div>
          </div>
        )}
      </div>

      <div className="p-6 bg-white">
        <div className="flex flex-wrap gap-2 mb-3">
            {recipe.tags.map((tag, i) => (
                <span key={i} className="px-2 py-1 bg-orange-100 text-orange-800 text-xs rounded-md">
                    {tag}
                </span>
            ))}
        </div>
        
        <h2 className={`font-bold text-stone-800 mb-4 ${isSeniorMode ? 'text-3xl' : 'text-2xl'}`}>
          {recipe.name}
        </h2>
        
        <div className="flex items-center gap-6 mb-6 text-stone-600">
          <div className="flex items-center gap-2">
            <Clock className="text-orange-500" />
            <span className="font-bold">{recipe.cookingTime}分</span>
          </div>
          <div className="flex items-center gap-2">
            <Wallet className="text-orange-500" />
            <span className="font-bold">約{recipe.costPerServing}円</span>
          </div>
        </div>

        <div className="mb-8">
          <h3 className="font-bold text-lg mb-3 flex items-center gap-2 border-b-2 border-orange-100 pb-2">
            <Utensils size={20} className="text-orange-500" /> 材料 (2人分)
          </h3>
          <ul className={`space-y-2 ${textSize}`}>
            {recipe.ingredients.map((ing, idx) => (
              <li key={idx} className="flex justify-between border-b border-stone-100 py-2">
                <span>{ing.name}</span>
                <span className="font-medium text-stone-500">{ing.amount}</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="font-bold text-lg mb-4 flex items-center gap-2 border-b-2 border-orange-100 pb-2">
            <Utensils size={20} className="text-orange-500" /> 作り方
          </h3>
          <div className="space-y-6">
            {recipe.steps.map((step, idx) => (
              <div key={idx} className="flex gap-4">
                <div className="flex-shrink-0 w-8 h-8 bg-orange-500 text-white rounded-full flex items-center justify-center font-bold">
                  {idx + 1}
                </div>
                <p className={`text-stone-700 leading-relaxed ${textSize}`}>
                  {step}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default RecipeDetail;