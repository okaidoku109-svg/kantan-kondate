import React, { useState, useEffect } from 'react';
import { WeeklyPlan } from '../types';
import { CheckSquare, Square, Trash2, Plus } from 'lucide-react';

interface ShoppingListProps {
  plan: WeeklyPlan | null;
  isSeniorMode: boolean;
}

interface ShoppingItem {
  name: string;
  amount: string;
  checked: boolean;
  category: string;
}

interface CategoryItems {
  [category: string]: ShoppingItem[];
}

const DEFAULT_CATEGORIES: CategoryItems = {
  '🥩 肉': [
    { name: '鶏もも肉', amount: '', checked: false, category: '🥩 肉' },
    { name: '鶏むね肉', amount: '', checked: false, category: '🥩 肉' },
    { name: '豚バラ肉', amount: '', checked: false, category: '🥩 肉' },
    { name: '豚こま切れ', amount: '', checked: false, category: '🥩 肉' },
    { name: 'ひき肉', amount: '', checked: false, category: '🥩 肉' },
    { name: '牛肉', amount: '', checked: false, category: '🥩 肉' },
  ],
  '🐟 魚': [
    { name: '鮭', amount: '', checked: false, category: '🐟 魚' },
    { name: 'さば', amount: '', checked: false, category: '🐟 魚' },
    { name: 'ぶり', amount: '', checked: false, category: '🐟 魚' },
    { name: 'えび', amount: '', checked: false, category: '🐟 魚' },
    { name: 'いか', amount: '', checked: false, category: '🐟 魚' },
    { name: 'ツナ缶', amount: '', checked: false, category: '🐟 魚' },
  ],
  '🥬 野菜': [
    { name: 'キャベツ', amount: '', checked: false, category: '🥬 野菜' },
    { name: '玉ねぎ', amount: '', checked: false, category: '🥬 野菜' },
    { name: 'にんじん', amount: '', checked: false, category: '🥬 野菜' },
    { name: 'じゃがいも', amount: '', checked: false, category: '🥬 野菜' },
    { name: 'ほうれん草', amount: '', checked: false, category: '🥬 野菜' },
    { name: 'もやし', amount: '', checked: false, category: '🥬 野菜' },
    { name: 'トマト', amount: '', checked: false, category: '🥬 野菜' },
    { name: 'きゅうり', amount: '', checked: false, category: '🥬 野菜' },
    { name: 'ねぎ', amount: '', checked: false, category: '🥬 野菜' },
    { name: 'なす', amount: '', checked: false, category: '🥬 野菜' },
  ],
  '🥚 卵・乳製品': [
    { name: '卵', amount: '', checked: false, category: '🥚 卵・乳製品' },
    { name: '牛乳', amount: '', checked: false, category: '🥚 卵・乳製品' },
    { name: 'バター', amount: '', checked: false, category: '🥚 卵・乳製品' },
    { name: 'チーズ', amount: '', checked: false, category: '🥚 卵・乳製品' },
    { name: 'ヨーグルト', amount: '', checked: false, category: '🥚 卵・乳製品' },
  ],
  '🍚 その他': [
    { name: '豆腐', amount: '', checked: false, category: '🍚 その他' },
    { name: '油揚げ', amount: '', checked: false, category: '🍚 その他' },
    { name: 'こんにゃく', amount: '', checked: false, category: '🍚 その他' },
    { name: 'パン', amount: '', checked: false, category: '🍚 その他' },
    { name: '米', amount: '', checked: false, category: '🍚 その他' },
  ],
};

const CATEGORY_ORDER = ['🥩 肉', '🐟 魚', '🥬 野菜', '🥚 卵・乳製品', '🍚 その他'];

const ShoppingList: React.FC<ShoppingListProps> = ({ plan, isSeniorMode }) => {
  const [categoryItems, setCategoryItems] = useState<CategoryItems>(DEFAULT_CATEGORIES);
  const [newItemName, setNewItemName] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('🍚 その他');

  useEffect(() => {
    if (plan) {
      // 献立から材料を追加
      const updatedCategories = { ...DEFAULT_CATEGORIES };
      plan.menus.forEach(menu => {
        [menu.mainDish, menu.sideDish, menu.soup].forEach(dish => {
          dish.ingredients.forEach(ing => {
            // 既存のアイテムにない場合は「その他」に追加
            const existsInAny = Object.values(updatedCategories).some(
              items => items.some(item => item.name === ing.name)
            );
            if (!existsInAny) {
              updatedCategories['🍚 その他'].push({
                name: ing.name,
                amount: ing.amount,
                checked: false,
                category: '🍚 その他'
              });
            }
          });
        });
      });
      setCategoryItems(updatedCategories);
    }
  }, [plan]);

  const toggleCheck = (category: string, index: number) => {
    setCategoryItems(prev => {
      const updated = { ...prev };
      updated[category] = [...updated[category]];
      updated[category][index] = {
        ...updated[category][index],
        checked: !updated[category][index].checked
      };
      return updated;
    });
  };

  const addNewItem = () => {
    if (!newItemName.trim()) return;
    setCategoryItems(prev => {
      const updated = { ...prev };
      updated[selectedCategory] = [
        ...updated[selectedCategory],
        { name: newItemName.trim(), amount: '', checked: false, category: selectedCategory }
      ];
      return updated;
    });
    setNewItemName('');
  };

  const clearChecked = () => {
    setCategoryItems(prev => {
      const updated: CategoryItems = {};
      Object.keys(prev).forEach(category => {
        updated[category] = prev[category].map(item => ({ ...item, checked: false }));
      });
      return updated;
    });
  };

  const checkedCount = Object.values(categoryItems).flat().filter(item => item.checked).length;
  const totalCount = Object.values(categoryItems).flat().length;

  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-stone-100">
       <div className="flex items-center justify-between mb-6">
         <h2 className={`font-bold flex items-center gap-2 ${isSeniorMode ? 'text-2xl' : 'text-xl'}`}>
            <CheckSquare className="text-orange-500" /> 買い物リスト
         </h2>
         <span className="text-sm text-stone-500">
           {checkedCount} / {totalCount} 完了
         </span>
       </div>

       {/* 新しいアイテムを追加 */}
       <div className="flex gap-2 mb-6">
         <input
           type="text"
           value={newItemName}
           onChange={(e) => setNewItemName(e.target.value)}
           onKeyPress={(e) => e.key === 'Enter' && addNewItem()}
           placeholder="追加したい食材..."
           className={`flex-1 p-3 border-2 border-stone-200 rounded-xl focus:border-orange-500 outline-none ${isSeniorMode ? 'text-lg' : 'text-base'}`}
         />
         <select
           value={selectedCategory}
           onChange={(e) => setSelectedCategory(e.target.value)}
           className="p-3 border-2 border-stone-200 rounded-xl focus:border-orange-500 outline-none text-sm"
         >
           {CATEGORY_ORDER.map(cat => (
             <option key={cat} value={cat}>{cat}</option>
           ))}
         </select>
         <button
           onClick={addNewItem}
           className="p-3 bg-orange-500 text-white rounded-xl hover:bg-orange-600"
         >
           <Plus size={20} />
         </button>
       </div>
       
       {/* カテゴリごとの食材リスト */}
       <div className="space-y-6">
         {CATEGORY_ORDER.map(category => (
           <div key={category}>
             <h3 className={`font-bold mb-3 text-stone-700 ${isSeniorMode ? 'text-xl' : 'text-lg'}`}>
               {category}
             </h3>
             <div className="grid grid-cols-2 gap-2">
               {categoryItems[category].map((item, idx) => (
                 <div 
                   key={idx} 
                   onClick={() => toggleCheck(category, idx)}
                   className={`flex items-center gap-2 p-3 rounded-xl cursor-pointer transition-all border-2 ${
                     item.checked 
                       ? 'bg-orange-50 border-orange-300 opacity-60' 
                       : 'bg-stone-50 border-transparent hover:border-orange-300'
                   }`}
                 >
                   {item.checked ? (
                     <CheckSquare className="text-orange-500 flex-shrink-0" size={20} />
                   ) : (
                     <Square className="text-stone-300 flex-shrink-0" size={20} />
                   )}
                   <span className={`${isSeniorMode ? 'text-lg' : 'text-base'} ${item.checked ? 'line-through text-stone-500' : ''}`}>
                     {item.name}
                   </span>
                 </div>
               ))}
             </div>
           </div>
         ))}
       </div>
       
       <div className="mt-6 pt-4 border-t border-stone-100 flex justify-end">
          <button 
            onClick={clearChecked}
            className="text-stone-400 text-sm flex items-center gap-2 hover:text-orange-500"
          >
            <Trash2 size={16} /> チェックをすべて外す
          </button>
       </div>
    </div>
  );
};

export default ShoppingList;