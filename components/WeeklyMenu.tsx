import React, { useState, useEffect } from 'react';
import { WeeklyPlan, DailyMenu, Recipe } from '../types';
import { Clock, Wallet, ChevronRight, RefreshCw, UtensilsCrossed } from 'lucide-react';
import FridgeSearch from './FridgeSearch';
import { getRecipeImageUrlAsync, getRecipeImageUrl, getLocalImageUrl } from '../services/imageService';

interface WeeklyMenuProps {
  plan: WeeklyPlan | null;
  isLoading: boolean;
  onRegenerate: () => void;
  onSelectRecipe: (recipe: Recipe) => void;
  isSeniorMode: boolean;
  csvRecipes?: Recipe[];
}

const WeeklyMenu: React.FC<WeeklyMenuProps> = ({ plan, isLoading, onRegenerate, onSelectRecipe, isSeniorMode, csvRecipes = [] }) => {
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 space-y-4">
        <RefreshCw className="animate-spin text-orange-500" size={48} />
        <p className="text-xl text-stone-600 font-medium">献立を考えています...</p>
        <p className="text-sm text-stone-400">栄養バランスと予算を計算中</p>
      </div>
    );
  }

  const RecipeCompactCard = ({ recipe, type }: { recipe: Recipe, type: string }) => {
    const [imageUrl, setImageUrl] = useState<string>('');
    const [imageLoading, setImageLoading] = useState(true);
    const [imageError, setImageError] = useState(false);

    useEffect(() => {
      // image_pathが直接指定されている場合はそれを使用
      if (recipe.image_path) {
        const imagePath = recipe.image_path.trim();
        // image_pathが既にフルパスの場合はそのまま使用、そうでなければ/images/を追加
        const finalPath = imagePath.startsWith('/') ? imagePath : `/images/${imagePath}`;
        console.log(`[WeeklyMenu] Recipe "${recipe.name}": image_path="${imagePath}" -> finalPath="${finalPath}"`);
        setImageUrl(finalPath);
        setImageLoading(false);
        setImageError(false);
        return;
      }
      
      if (import.meta.env.DEV) {
        console.log(`[WeeklyMenu] No image_path found for recipe: "${recipe.name}", imageKey: "${recipe.imageKey}"`);
      }

      const loadImage = async () => {
        setImageLoading(true);
        setImageError(false);
        try {
          const url = await getRecipeImageUrlAsync(
            recipe.name,
            recipe.cuisineType,
            200,
            200,
            recipe.imageKeyword,
            recipe.imageKey
          );
          
          if (import.meta.env.DEV) {
            console.log(`[WeeklyMenu] Setting image URL: "${url}" for recipe: "${recipe.name}"`);
          }
          
          setImageUrl(url);
        } catch (error) {
          console.error('Error loading image:', error);
          console.log('Recipe data:', { name: recipe.name, imageKey: recipe.imageKey, imageKeyword: recipe.imageKeyword });
          // フォールバック画像を試す
          const fallbackUrl = getLocalImageUrl(recipe.name, recipe.imageKey) || 
            getRecipeImageUrl(recipe.name, recipe.cuisineType, 200, 200, recipe.imageKeyword);
          if (import.meta.env.DEV) {
            console.log(`[WeeklyMenu] Using fallback URL: "${fallbackUrl}"`);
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
        className="bg-white rounded-xl p-4 shadow-sm border border-stone-100 flex items-center gap-4 cursor-pointer hover:border-orange-300 transition-colors"
      >
        {/* 画像またはアイコン */}
        <div className="w-16 h-16 rounded-lg bg-stone-100 flex-shrink-0 overflow-hidden flex items-center justify-center">
          {imageLoading && !recipe.image_path ? (
            <div className="animate-pulse text-stone-400 text-xs">読み込み中</div>
          ) : imageError || !imageUrl ? (
            <UtensilsCrossed size={20} className="text-orange-500" />
          ) : (
            <img 
              src={recipe.image_path || imageUrl} 
              alt={recipe.name}
              className="w-full h-full object-cover"
              onError={(e) => {
                const currentSrc = recipe.image_path || imageUrl;
                const target = e.target as HTMLImageElement;
                console.error(`[WeeklyMenu] Image load error for recipe "${recipe.name}": URL="${currentSrc}"`);
                console.error(`[WeeklyMenu] Error details:`, {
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
                  fallbackUrl = getRecipeImageUrl(recipe.name, recipe.cuisineType, 200, 200, recipe.imageKeyword);
                }
                
                console.log(`[WeeklyMenu] Trying fallback URL: "${fallbackUrl}"`);
                
                if (fallbackUrl && fallbackUrl !== currentSrc) {
                  target.src = fallbackUrl;
                } else {
                  console.error(`[WeeklyMenu] No valid fallback URL found. Current: "${currentSrc}", Fallback: "${fallbackUrl}"`);
                }
              }}
              onLoad={() => {
                if (import.meta.env.DEV) {
                  console.log(`✓ Image loaded successfully: ${recipe.image_path || imageUrl}`);
                }
              }}
            />
          )}
        </div>
        <div className="flex-grow">
          <div className="text-xs font-bold text-orange-600 uppercase tracking-wider mb-1">
            {type}
          </div>
          <h3 className={`font-bold text-stone-800 mb-1 ${isSeniorMode ? 'text-xl' : 'text-lg'}`}>
            {recipe.name}
          </h3>
          <div className="flex items-center gap-3 text-stone-500 text-sm">
            <span className="flex items-center gap-1"><Clock size={14} /> {recipe.cookingTime}分</span>
            <span className="flex items-center gap-1"><Wallet size={14} /> ¥{recipe.costPerServing}</span>
          </div>
        </div>
        <ChevronRight className="text-stone-300 flex-shrink-0" />
      </div>
    );
  };

  const MenuSet = ({ menu, title, subtitle, cuisineType }: { menu: DailyMenu, title: string, subtitle: string, cuisineType: string }) => {
    let bgColor = "bg-orange-100";
    let titleColor = "text-orange-900";
    
    if (cuisineType === "洋食") {
      bgColor = "bg-yellow-100";
      titleColor = "text-yellow-900";
    } else if (cuisineType === "中華") {
      bgColor = "bg-red-100";
      titleColor = "text-red-900";
    } else if (cuisineType === "和食") {
      bgColor = "bg-green-100";
      titleColor = "text-green-900";
    }

    return (
      <div className="animate-fade-in mb-10">
         <div className={`${bgColor} rounded-2xl p-6 mb-4`}>
            <div className="flex justify-between items-start">
                <div>
                    <h2 className={`font-bold ${titleColor} mb-2 ${isSeniorMode ? 'text-2xl' : 'text-xl'}`}>
                        {title}
                    </h2>
                    <p className={`${titleColor} opacity-80 mb-4`}>
                        {subtitle}
                    </p>
                </div>
                <span className={`px-3 py-1 rounded-full bg-white/60 font-bold text-sm ${titleColor}`}>
                    {cuisineType}
                </span>
            </div>
            
            <div className={`flex items-center gap-4 ${titleColor} font-medium bg-white/50 p-3 rounded-lg inline-flex`}>
              <div className="flex items-center gap-2">
                <Clock size={18} /> 
                合計 {menu.mainDish.cookingTime + menu.sideDish.cookingTime + menu.soup.cookingTime}分
              </div>
              <div className={`w-px h-4 bg-current opacity-30`}></div>
              <div className="flex items-center gap-2">
                <Wallet size={18} /> 
                約 {menu.mainDish.costPerServing + menu.sideDish.costPerServing + menu.soup.costPerServing}円/人
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <RecipeCompactCard recipe={menu.mainDish} type="主菜" />
            <RecipeCompactCard recipe={menu.sideDish} type="副菜" />
            <RecipeCompactCard recipe={menu.soup} type="汁物" />
          </div>
      </div>
    );
  };

  const renderMenu = () => {
    if (!plan) {
      return (
        <div className="text-center py-10 bg-white rounded-2xl shadow-sm border border-stone-100 mb-8 relative">
          <p className="text-stone-500 mb-6">まだ献立がありません</p>
          <button 
            onClick={onRegenerate}
            className="bg-orange-500 text-white px-6 py-3 rounded-full font-bold shadow hover:bg-orange-600 transition-transform transform hover:scale-105"
          >
            献立を作成する
          </button>
        </div>
      );
    }

    const currentMenu = plan.menus[selectedDayIndex];

    return (
      <div>
        {/* Weekly Tabs */}
        <div className="flex overflow-x-auto no-scrollbar gap-2 pb-2 pt-2 mb-4">
          {plan.menus.map((menu, index) => (
            <button
              key={index}
              onClick={() => setSelectedDayIndex(index)}
              className={`flex-shrink-0 px-5 py-3 rounded-full font-bold transition-all ${
                selectedDayIndex === index 
                  ? 'bg-stone-800 text-white shadow-md transform scale-105' 
                  : 'bg-white text-stone-500 border border-stone-200'
              }`}
            >
              <div className="flex flex-col items-center">
                  <span>{menu.day}</span>
                  <span className="text-[10px] font-normal opacity-80">{menu.cuisineType}</span>
              </div>
            </button>
          ))}
        </div>

        {/* Standard Weekly Menu Display */}
        <MenuSet 
          menu={currentMenu} 
          title={`${currentMenu.day}曜日の献立`} 
          subtitle="一汁二菜のバランス献立"
          cuisineType={currentMenu.cuisineType}
        />

        {/* Actions */}
        <div className="pt-4 flex justify-center">
          <button 
            onClick={onRegenerate}
            className="text-stone-400 text-sm flex items-center gap-2 hover:text-orange-500"
          >
            <RefreshCw size={16} />
            献立を作り直す
          </button>
        </div>
      </div>
    );
  };

  return (
    <div>
       {renderMenu()}
       
       <div className="border-t-4 border-stone-200 my-8 rounded-full opacity-30"></div>

       {/* Embedded Fridge Search */}
       <FridgeSearch onSelectRecipe={onSelectRecipe} isSeniorMode={isSeniorMode} csvRecipes={csvRecipes} />
    </div>
  );
};

export default WeeklyMenu;