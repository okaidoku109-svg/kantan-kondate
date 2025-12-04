import React from 'react';
import { Recipe } from '../types';
import { Clock, Wallet, ArrowLeft, Heart, Utensils } from 'lucide-react';

interface RecipeDetailProps {
  recipe: Recipe;
  onBack: () => void;
  isSeniorMode: boolean;
}

const RecipeDetail: React.FC<RecipeDetailProps> = ({ recipe, onBack, isSeniorMode }) => {
  const textSize = isSeniorMode ? 'text-xl' : 'text-base';
  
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