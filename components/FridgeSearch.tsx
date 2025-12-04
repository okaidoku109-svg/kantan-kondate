import React, { useState } from 'react';
import { suggestRecipesFromFridge } from '../services/geminiService';
import { Recipe } from '../types';
import { Search, Plus, X, Loader2, ChefHat, Utensils, Clock } from 'lucide-react';

interface FridgeSearchProps {
  onSelectRecipe: (recipe: Recipe) => void;
  isSeniorMode: boolean;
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

const FridgeSearch: React.FC<FridgeSearchProps> = ({ onSelectRecipe, isSeniorMode }) => {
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
      const results = await suggestRecipesFromFridge(items);
      setRecipes(results);
    } catch (error) {
      console.error(error);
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
          <div 
            key={recipe.id}
            onClick={() => onSelectRecipe(recipe)}
            className="bg-white rounded-xl shadow-sm border border-stone-100 cursor-pointer hover:shadow-md transition-shadow animate-slide-up"
          >
            <div className="p-4">
              <div className="flex items-center justify-between mb-1">
                <h3 className={`font-bold ${isSeniorMode ? 'text-xl' : 'text-lg'} text-stone-800 line-clamp-1`}>
                  {recipe.name}
                </h3>
                {recipe.cuisineType && (
                  <span className={`px-2 py-1 rounded text-xs font-bold ${getCuisineBadgeStyle(recipe.cuisineType)}`}>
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
        ))}
      </div>
    </div>
  );
};

export default FridgeSearch;