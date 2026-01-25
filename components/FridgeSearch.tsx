import React, { useState, useEffect } from 'react';
import { suggestRecipesFromFridge } from '../services/geminiService';
import { Recipe } from '../types';
import { Search, Plus, X, Loader2, ChefHat, Utensils, Clock, UtensilsCrossed } from 'lucide-react';
import { getRecipeImageUrlAsync, getRecipeImageUrl, getLocalImageUrl } from '../services/imageService';

interface FridgeSearchProps {
  onSelectRecipe: (recipe: Recipe) => void;
  isSeniorMode: boolean;
  csvRecipes?: Recipe[];
}

const CATEGORIES = [
  { name: '豚肉', emoji: '🐷' },
  { name: '鶏肉', emoji: '🐔' },
  { name: '卵', emoji: '🥚' },
  { name: '魚', emoji: '🐟' },
  { name: '野菜', emoji: '🥬' },
  { name: '麺', emoji: '🍜' },
  { name: 'ごはん', emoji: '🍚' },
  { name: 'レンチン', emoji: '⚡' },
];

const FridgeSearch: React.FC<FridgeSearchProps> = ({ onSelectRecipe, isSeniorMode, csvRecipes = [] }) => {
  const [input, setInput] = useState('');
  const [ingredients, setIngredients] = useState<string[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const handleAdd = () => {
    if (input.trim()) {
      setIngredients([...ingredients, input.trim()]);
      setInput('');
    }
  };

  const fetchRecipes = async (items: string[]) => {
    if (items.length === 0) return;
    setIsLoading(true);
    try {
      console.log(`[FridgeSearch] Searching recipes for ingredients: ${items.join(', ')}`);
      console.log(`[FridgeSearch] Available CSV recipes: ${csvRecipes.length}`);
      
      // CSVから読み込んだレシピを渡す
      const results = await suggestRecipesFromFridge(items, csvRecipes.length > 0 ? csvRecipes : undefined);
      setRecipes(results);
      
      console.log(`[FridgeSearch] Found ${results.length} recipes for ingredients: ${items.join(', ')}`);
      
      if (results.length === 0) {
        console.warn(`[FridgeSearch] No recipes found. CSV recipes count: ${csvRecipes.length}`);
      }
    } catch (error) {
      console.error('[FridgeSearch] Error searching recipes:', error);
      alert("レシピの検索に失敗しました。");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = () => {
    fetchRecipes(ingredients);
  };

  const handleCategorySelect = (categoryName: string) => {
    const newIngredients = [categoryName];
    setIngredients(newIngredients);
    fetchRecipes(newIngredients);
  };

  const removeIngredient = (index: number) => {
    setIngredients(ingredients.filter((_, i) => i !== index));
  };

  const getCuisineBadgeStyle = (type?: string) => {
    switch (type) {
      case '洋食':
        return 'bg-yellow-100 text-yellow-800';
      case '中華':
        return 'bg-red-100 text-red-800';
      case '和食':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-stone-100 text-stone-600';
    }
  };

  // レシピカードコンポーネント（画像表示付き）
  const RecipeCard = ({ recipe, onSelectRecipe, isSeniorMode }: { recipe: Recipe, onSelectRecipe: (recipe: Recipe) => void, isSeniorMode: boolean }) => {
    const [imageUrl, setImageUrl] = useState<string>('');
    const [imageLoading, setImageLoading] = useState(true);
    const [imageError, setImageError] = useState(false);

    useEffect(() => {
      // image_pathが直接指定されている場合はそれを使用
      if (recipe.image_path) {
        const imagePath = recipe.image_path.trim();
        // image_pathが既にフルパスの場合はそのまま使用、そうでなければ/images/を追加
        const finalPath = imagePath.startsWith('/') ? imagePath : `/images/${imagePath}`;
        console.log(`[FridgeSearch] Recipe "${recipe.name}": image_path="${imagePath}" -> finalPath="${finalPath}"`);
        setImageUrl(finalPath);
        setImageLoading(false);
        setImageError(false);
        return;
      }
      
      if (import.meta.env.DEV) {
        console.log(`[FridgeSearch] No image_path found for recipe: "${recipe.name}", imageKey: "${recipe.imageKey}"`);
      }

      const loadImage = async () => {
        setImageLoading(true);
        setImageError(false);
        try {
          const url = await getRecipeImageUrlAsync(
            recipe.name,
            recipe.cuisineType,
            300,
            200,
            recipe.imageKeyword,
            recipe.imageKey
          );
          
          if (import.meta.env.DEV) {
            console.log(`[FridgeSearch] Setting image URL: "${url}" for recipe: "${recipe.name}"`);
          }
          
          setImageUrl(url);
        } catch (error) {
          console.error('Error loading image:', error);
          // フォールバック画像を試す
          const fallbackUrl = getLocalImageUrl(recipe.name, recipe.imageKey) || 
            getRecipeImageUrl(recipe.name, recipe.cuisineType, 300, 200, recipe.imageKeyword);
          if (import.meta.env.DEV) {
            console.log(`[FridgeSearch] Using fallback URL: "${fallbackUrl}"`);
          }
          setImageUrl(fallbackUrl);
          setImageError(true);
        } finally {
          setImageLoading(false);
        }
      };

      loadImage();
    }, [recipe.name, recipe.cuisineType, recipe.imageKeyword, recipe.imageKey, recipe.image_path]);

    return (
      <div 
        onClick={() => onSelectRecipe(recipe)}
        className="bg-white rounded-xl shadow-sm border border-stone-100 cursor-pointer hover:shadow-md transition-shadow animate-slide-up overflow-hidden"
      >
        <div className="flex">
          {/* 画像 */}
          <div className="w-32 h-32 flex-shrink-0 bg-stone-100 overflow-hidden">
            {imageLoading && !recipe.image_path ? (
              <div className="w-full h-full flex items-center justify-center">
                <div className="animate-pulse text-stone-400 text-xs">読み込み中</div>
              </div>
            ) : imageError || !imageUrl ? (
              <div className="w-full h-full flex items-center justify-center">
                <UtensilsCrossed size={24} className="text-orange-500" />
              </div>
            ) : (
              <img 
                src={recipe.image_path || imageUrl} 
                alt={recipe.name}
                className="w-full h-full object-cover"
                onError={(e) => {
                  const currentSrc = recipe.image_path || imageUrl;
                  const target = e.target as HTMLImageElement;
                  console.error(`[FridgeSearch] Image load error for recipe "${recipe.name}": URL="${currentSrc}"`);
                  console.error(`[FridgeSearch] Error details:`, {
                    name: recipe.name,
                    image_path: recipe.image_path,
                    imageKey: recipe.imageKey,
                    imageKeyword: recipe.imageKeyword,
                    attemptedUrl: currentSrc,
                    windowLocation: window.location.href
                  });
                  setImageError(true);
                  
                  // フォールバック画像を試す
                  // まず、imageKeyから直接パスを構築してみる
                  let fallbackUrl: string | null = null;
                  
                  if (recipe.imageKey) {
                    const imageKey = recipe.imageKey.trim();
                    if (imageKey.startsWith('/')) {
                      fallbackUrl = imageKey;
                    } else if (imageKey.includes('.')) {
                      fallbackUrl = `/images/${imageKey}`;
                    }
                  }
                  
                  // imageKeyから取得できない場合、getLocalImageUrlを試す
                  if (!fallbackUrl) {
                    fallbackUrl = getLocalImageUrl(recipe.name, recipe.imageKey);
                  }
                  
                  // それでも取得できない場合、Unsplashのフォールバック画像を使用
                  if (!fallbackUrl) {
                    fallbackUrl = getRecipeImageUrl(recipe.name, recipe.cuisineType, 300, 200, recipe.imageKeyword);
                  }
                  
                  console.log(`[FridgeSearch] Trying fallback URL: "${fallbackUrl}"`);
                  
                  if (fallbackUrl && fallbackUrl !== currentSrc) {
                    target.src = fallbackUrl;
                  } else {
                    console.error(`[FridgeSearch] No valid fallback URL found. Current: "${currentSrc}", Fallback: "${fallbackUrl}"`);
                  }
                }}
                onLoad={() => {
                  if (import.meta.env.DEV) {
                    console.log(`✓ FridgeSearch image loaded: ${recipe.image_path || imageUrl}`);
                  }
                }}
              />
            )}
          </div>
          
          {/* レシピ情報 */}
          <div className="p-4 flex-grow">
            <div className="flex items-start justify-between mb-1">
              <h3 className={`font-bold ${isSeniorMode ? 'text-xl' : 'text-lg'} text-stone-800 line-clamp-1 flex-1`}>
                {recipe.name}
              </h3>
              {recipe.cuisineType && (
                <span className={`px-2 py-1 rounded text-xs font-bold ml-2 flex-shrink-0 ${getCuisineBadgeStyle(recipe.cuisineType)}`}>
                  {recipe.cuisineType}
                </span>
              )}
            </div>
            <p className="text-stone-500 text-sm line-clamp-2 mb-3">{recipe.description}</p>
            <div className="flex items-center justify-between text-sm text-stone-600">
              <div className="flex items-center gap-2">
                <Clock size={14} className="text-orange-500" />
                <span>{recipe.cookingTime}分</span>
              </div>
              <div className="flex items-center gap-2 text-orange-600 font-medium">
                 <ChefHat size={16} />
                 材料費: ¥{recipe.costPerServing}/人
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-stone-100">
        <h2 className={`font-bold mb-4 flex items-center gap-2 ${isSeniorMode ? 'text-2xl' : 'text-xl'}`}>
          <Utensils className="text-orange-500" /> 食材からレシピを探す
        </h2>

        {/* Quick Categories */}
        <div className="mb-6">
          <p className="text-sm text-stone-500 mb-2 font-bold">人気の食材・カテゴリー</p>
          <div className="grid grid-cols-4 gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.name}
                onClick={() => handleCategorySelect(cat.name)}
                className="flex flex-col items-center justify-center p-2 bg-stone-50 border border-stone-200 rounded-xl hover:bg-orange-50 hover:border-orange-300 transition-all active:scale-95"
              >
                <span className="text-2xl mb-1">{cat.emoji}</span>
                <span className="text-xs font-bold text-stone-700 whitespace-nowrap">{cat.name}</span>
              </button>
            ))}
          </div>
        </div>
        
        <div className="border-t border-stone-100 my-4"></div>

        <p className="text-sm text-stone-500 mb-2 font-bold">冷蔵庫の中身を入力して検索</p>
        <div className="flex gap-2 mb-4">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
            placeholder="例：大根、豚肉、卵"
            className="flex-grow p-3 border-2 border-stone-200 rounded-xl focus:border-orange-500 outline-none bg-stone-50"
          />
          <button 
            onClick={handleAdd}
            className="bg-stone-800 text-white p-3 rounded-xl hover:bg-stone-700"
          >
            <Plus size={24} />
          </button>
        </div>

        {/* Tags */}
        <div className="flex flex-wrap gap-2 mb-6 min-h-[32px]">
          {ingredients.length > 0 ? (
            ingredients.map((ing, idx) => (
              <span key={idx} className="bg-orange-100 text-orange-800 px-3 py-1 rounded-full flex items-center gap-1 animate-fade-in">
                {ing}
                <button onClick={() => removeIngredient(idx)} className="hover:text-orange-600"><X size={14} /></button>
              </span>
            ))
          ) : (
             <span className="text-stone-400 text-sm flex items-center">食材を入力するか、上のボタンから選択してください</span>
          )}
        </div>

        <button
          onClick={handleSearch}
          disabled={ingredients.length === 0 || isLoading}
          className="w-full bg-orange-500 text-white py-3 rounded-xl font-bold shadow-md disabled:bg-stone-300 disabled:cursor-not-allowed flex justify-center items-center gap-2"
        >
          {isLoading ? <Loader2 className="animate-spin" /> : <Search />}
          レシピを検索する
        </button>
      </div>

      {/* Results */}
      <div className="space-y-4">
        {recipes.length > 0 && (
          <h3 className={`font-bold text-stone-700 px-1 ${isSeniorMode ? 'text-xl' : 'text-lg'}`}>
             提案レシピ
          </h3>
        )}
        
        {recipes.map((recipe) => (
          <RecipeCard key={recipe.id} recipe={recipe} onSelectRecipe={onSelectRecipe} isSeniorMode={isSeniorMode} />
        ))}
      </div>
    </div>
  );
};

export default FridgeSearch;