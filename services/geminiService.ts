import { GoogleGenAI, Type } from "@google/genai";
import { UserProfile, WeeklyPlan, Recipe } from '../types';

// ★ フロントエンド直叩き用（開発モード専用）
const getClient = () => {
  const apiKey = import.meta.env.VITE_API_KEY;
  if (!apiKey) {
    console.error("[geminiService] VITE_API_KEY is not defined");
    throw new Error("VITE_API_KEY is not defined. Please create a .env file with VITE_API_KEY=your_api_key");
  }
  return new GoogleGenAI({ apiKey });
};

// 実際のGemini呼び出し（開発時のローカル専用）
const generateWeeklyMenuWithGemini = async (profile: UserProfile, availableRecipes?: Recipe[]): Promise<WeeklyPlan> => {
  const ai = getClient();
  
  const themes = [
    "旬の野菜をできるだけ取り入れてください。",
    "定番メニューと少し変わったメニューをバランスよく混ぜてください。",
    "できるだけ同じメニューが続かないように、バリエーション豊かにしてください。",
    "ご飯が進むおかずを意識しつつ、重たくなりすぎないようにしてください。",
    "子どもも大人も食べやすい、親しみやすい家庭料理を中心にしてください。",
    "和食・洋食・中華のバランスを日ごとに変えて、飽きにくい献立にしてください。",
    "揚げ物・炒め物・煮物・焼き物など、調理法にも変化をつけてください。"
  ];
  const randomTheme = themes[Math.floor(Math.random() * themes.length)];
  
  // Prompt customization based on profile
  const seniorInstruction = profile.isSeniorMode 
    ? "シニア向けに、和食中心で消化に良く、塩分控えめな健康的なメニューにしてください。文字は読みやすく簡潔に。" 
    : "";

  const childInstruction = profile.childAgeGroup !== 'none'
    ? `子供（${profile.childAgeGroup === 'infant' ? '幼児' : profile.childAgeGroup === 'elementary' ? '小学生' : '中高生'}・${profile.childGender === 'boy' ? '男の子' : profile.childGender === 'girl' ? '女の子' : ''}）も喜ぶ、栄養バランスの良いメニューにしてください。`
    : "";

  const allergyInstruction = profile.allergies 
    ? `以下の食材は絶対に使用しないでください: ${profile.allergies}` 
    : "";
  
  const dislikeInstruction = profile.dislikes
    ? `以下の食材は苦手なので、なるべく避けてください: ${profile.dislikes}`
    : "";

  const userInstruction = `利用者（${profile.userAgeGroup}・${profile.userGender === 'male' ? '男性' : profile.userGender === 'female' ? '女性' : ''}）と家族構成（${profile.familySize}人）に合わせた適量で提案してください。`;

  // CSVから読み込んだレシピをカテゴリ別に分類
  let recipeSelectionPrompt = '';
  let mainDishes: Recipe[] = [];
  let sideDishes: Recipe[] = [];
  let soups: Recipe[] = [];
  
  if (availableRecipes && availableRecipes.length > 0) {
    mainDishes = availableRecipes.filter(r => r.tags.some(t => t.includes('主菜') || t.includes('main')));
    sideDishes = availableRecipes.filter(r => r.tags.some(t => t.includes('副菜') || t.includes('side')));
    soups = availableRecipes.filter(r => r.tags.some(t => t.includes('汁物') || t.includes('soup')));
    
    // レシピの詳細情報を含める
    const allRecipes = availableRecipes.map(r => ({
      id: r.id,
      name: r.name,
      description: r.description,
      cuisineType: r.cuisineType || '和食',
      tags: r.tags,
      cookingTime: r.cookingTime,
      costPerServing: r.costPerServing,
      ingredients: r.ingredients,
      steps: r.steps,
      imageKey: r.imageKey,
      imageKeyword: r.imageKeyword,
      image_path: r.image_path
    }));
    
    // カテゴリー別にレシピを分類して表示
    const mainDishesList = mainDishes.map(r => ({
      id: r.id,
      name: r.name,
      cuisineType: r.cuisineType || '和食',
      tags: r.tags
    }));
    
    const sideDishesList = sideDishes.map(r => ({
      id: r.id,
      name: r.name,
      cuisineType: r.cuisineType || '和食',
      tags: r.tags
    }));
    
    const soupsList = soups.map(r => ({
      id: r.id,
      name: r.name,
      cuisineType: r.cuisineType || '和食',
      tags: r.tags
    }));
    
    recipeSelectionPrompt = `
【必須】以下のCSVから読み込んだレシピリストから、条件に合うレシピを選んで献立を作成してください。

【カテゴリー別レシピリスト】
主菜（${mainDishes.length}件）:
${JSON.stringify(mainDishesList, null, 2)}

副菜（${sideDishes.length}件）:
${JSON.stringify(sideDishesList, null, 2)}

汁物（${soups.length}件）:
${JSON.stringify(soupsList, null, 2)}

【全レシピリスト（詳細情報）】
${JSON.stringify(allRecipes, null, 2)}

【選び方のルール（厳守）】
1. カテゴリーの一致：
   - 主菜（mainDish）は必ず「主菜」タグがあるレシピから選んでください
   - 副菜（sideDish）は必ず「副菜」タグがあるレシピから選んでください
   - 汁物（soup）は必ず「汁物」タグがあるレシピから選んでください
   - カテゴリーが異なるレシピを選んではいけません（例：主菜タグのレシピを副菜として選ぶなど）

2. ジャンル（cuisineType）の一致：
   - 各日のcuisineType（和食、洋食、中華）に合わせて、同じジャンルのレシピを選んでください
   - 例：cuisineTypeが「和食」の場合、主菜・副菜・汁物すべて「和食」のレシピを選んでください
   - ジャンルが異なるレシピを選んではいけません

3. レシピ情報の使用：
   - レシピリストから選んだレシピの情報（id、名前、説明、材料、手順、調理時間、費用、imageKey、imageKeyword、image_pathなど）をそのまま使用してください
   - 各レシピの 'id' フィールドには、レシピリストの該当レシピのidをそのまま使用してください
   - 各レシピの 'imageKey'、'imageKeyword'、'image_path' は、レシピリストの該当レシピから取得してください

【CSVにないカテゴリーの処理】
- レシピリストに該当するカテゴリーのレシピがない場合（0件の場合）のみ、AIで新しいレシピを作成してください
- 例：主菜が0件の場合、主菜のみAIで作成し、副菜と汁物はレシピリストから選んでください
- AIで作成する場合は、以下の条件を満たすレシピを作成してください：
  * 忙しい人向けに、30分以内で作れるもの
  * 材料費が安いもの
  * 手順は簡潔に（3ステップ程度）
  * 各レシピについて、それが「和食」「洋食」「中華」のどれに該当するか判定してください
  * 各料理の 'imageKeyword' には、その料理の画像検索に使える英語キーワードを入れてください
`;
  }

  const prompt = `
以下の条件に基づいて、月曜日から金曜日までの5日間の夕食献立（一汁二菜）を作成してください。

【条件】
- ターゲット: 忙しいひとり親またはシニア
- 予算目安: 1週間で約${profile.budgetPerWeek}円
- ${userInstruction}
- ${seniorInstruction}
- ${childInstruction}
- ${allergyInstruction}
- ${dislikeInstruction}

${recipeSelectionPrompt}

【その他の条件】
- 5日間の献立の中に、和食・洋食・中華をランダムに組み込んでください。（シニアモードの場合は和食を多めに）
- 各日の 'cuisineType' フィールドには必ず「和食」「洋食」「中華」のいずれかを指定してください。
- 各日のcuisineTypeに合わせて、主菜・副菜・汁物すべて同じジャンル（cuisineType）のレシピを選んでください
  * 例：cuisineTypeが「和食」の場合、主菜・副菜・汁物すべて「和食」のレシピを選ぶ
  * 例：cuisineTypeが「洋食」の場合、主菜・副菜・汁物すべて「洋食」のレシピを選ぶ
- 1週間の中で同じ料理名がかぶりすぎないようにしてください。
- 次に示す今週のテーマを参考に、できるだけ楽しく・飽きにくい献立にしてください: ${randomTheme}

【重要】
- レシピリストから選んだレシピの情報をそのまま使用してください
- カテゴリー（主菜、副菜、汁物）とジャンル（和食、洋食、中華）を厳密に守ってください
- CSVに該当するカテゴリーとジャンルのレシピがない場合のみ、新しいレシピを作成してください

出力は以下のJSON形式でお願いします。
`;

  const ingredientSchema = {
    type: Type.OBJECT,
    properties: {
      name: { type: Type.STRING },
      amount: { type: Type.STRING },
    }
  };

  const recipeSchema = {
    type: Type.OBJECT,
    properties: {
      id: { type: Type.STRING },
      name: { type: Type.STRING },
      description: { type: Type.STRING },
      cookingTime: { type: Type.INTEGER },
      costPerServing: { type: Type.INTEGER },
      ingredients: { type: Type.ARRAY, items: ingredientSchema },
      steps: { type: Type.ARRAY, items: { type: Type.STRING } },
      tags: { type: Type.ARRAY, items: { type: Type.STRING } },
      cuisineType: { type: Type.STRING, description: "和食, 洋食, or 中華" },
      imageKey: { type: Type.STRING, description: "Image key for local image file" },
      imageKeyword: { type: Type.STRING, description: "English keyword for image search, e.g. 'grilled salmon', 'miso soup'" }
    }
  };

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          menus: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                day: { type: Type.STRING, description: "例: 月" },
                cuisineType: { type: Type.STRING, description: "和食, 洋食, or 中華" },
                mainDish: recipeSchema,
                sideDish: recipeSchema,
                soup: recipeSchema,
              }
            }
          }
        }
      }
    }
  });

  const text = response.text;
  if (!text) {
    throw new Error("No response from AI");
  }
 
  const plan = JSON.parse(text) as WeeklyPlan;
  
  // CSVから読み込んだレシピがある場合、該当するレシピの完全な情報を使用
  if (availableRecipes && availableRecipes.length > 0) {
    const replaceRecipeWithCsvData = (recipe: Recipe, category: 'main' | 'side' | 'soup', expectedCuisineType?: string): Recipe => {
      // カテゴリーに応じたレシピリストを取得
      const categoryRecipes = category === 'main' ? mainDishes : category === 'side' ? sideDishes : soups;
      
      // CSVに該当するカテゴリーのレシピがない場合、AIが生成したレシピをそのまま使用
      if (categoryRecipes.length === 0) {
        if (import.meta.env.DEV) {
          console.log(`[geminiService] CSVに${category === 'main' ? '主菜' : category === 'side' ? '副菜' : '汁物'}がないため、AIが生成したレシピを使用: "${recipe.name}"`);
        }
        return recipe;
      }
      
      // レシピ名またはIDで一致するものを探す（カテゴリーとジャンルも確認）
      let csvRecipe = categoryRecipes.find(r => 
        (r.name === recipe.name || r.id === recipe.id) ||
        (r.name.includes(recipe.name) || recipe.name.includes(r.name))
      );
      
      // ジャンルも一致するものを優先的に探す
      if (expectedCuisineType) {
        const cuisineMatch = categoryRecipes.find(r => 
          (r.name === recipe.name || r.id === recipe.id || r.name.includes(recipe.name) || recipe.name.includes(r.name)) &&
          r.cuisineType === expectedCuisineType
        );
        if (cuisineMatch) {
          csvRecipe = cuisineMatch;
        }
      }
      
      if (csvRecipe) {
        // CSVの完全なレシピ情報を取得
        const fullRecipe = availableRecipes!.find(r => r.id === csvRecipe!.id);
        if (fullRecipe) {
          // カテゴリーとジャンルが正しいか確認
          const hasCorrectCategory = fullRecipe.tags.some(t => 
            (category === 'main' && (t.includes('主菜') || t.includes('main'))) ||
            (category === 'side' && (t.includes('副菜') || t.includes('side'))) ||
            (category === 'soup' && (t.includes('汁物') || t.includes('soup')))
          );
          
          if (!hasCorrectCategory) {
            console.warn(`[geminiService] カテゴリーが一致しません: "${fullRecipe.name}" (期待: ${category}, 実際のタグ: ${fullRecipe.tags.join(', ')})`);
          }
          
          // CSVのレシピ情報をそのまま使用
          return {
            ...fullRecipe,
            // AIが選んだレシピのIDは保持（一貫性のため）
            id: recipe.id || fullRecipe.id,
          };
        }
      }
      
      // CSVに該当カテゴリーがあるのに一致しない場合は警告を出す
      console.warn(`[geminiService] CSVレシピリストに一致するレシピが見つかりませんでした: "${recipe.name}" (カテゴリー: ${category}, ジャンル: ${expectedCuisineType || '指定なし'})`);
      return recipe;
    };
    
    // 各日の献立のレシピをCSVのデータで置き換え（該当する場合のみ）
    plan.menus = plan.menus.map(menu => ({
      ...menu,
      mainDish: replaceRecipeWithCsvData(menu.mainDish, 'main', menu.cuisineType),
      sideDish: replaceRecipeWithCsvData(menu.sideDish, 'side', menu.cuisineType),
      soup: replaceRecipeWithCsvData(menu.soup, 'soup', menu.cuisineType),
    }));
  }
  
  return plan;
};

// 本番・開発共通のエクスポート関数
export const generateWeeklyMenu = async (profile: UserProfile, availableRecipes?: Recipe[]): Promise<WeeklyPlan> => {
  // CSVから読み込んだレシピがある場合は、それを使って献立を選ぶ
  if (availableRecipes && availableRecipes.length > 0) {
    // レシピリストから直接選ぶロジック（AIを使わない場合）
    // または、AIにレシピリストを渡して選ばせる
    return generateWeeklyMenuWithGemini(profile, availableRecipes);
  }

  // 本番（Vercelなど）ではサーバーレスAPI経由で呼び出し → APIキーはサーバー側だけに保持
  if (import.meta.env.PROD) {
    const res = await fetch("/api/generate-weekly-menu", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profile, availableRecipes }),
    });

    if (!res.ok) {
      console.error("Failed to call /api/generate-weekly-menu", await res.text());
      throw new Error("献立の作成に失敗しました（サーバーエラー）。");
    }

    return await res.json() as WeeklyPlan;
  }

  // 開発時: まずはAPIがあればそれを使う（vercel dev 用）
  try {
    const res = await fetch("/api/generate-weekly-menu", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profile, availableRecipes }),
    });
    if (res.ok) {
      return await res.json() as WeeklyPlan;
    }
  } catch {
    // dev環境でAPIが無いときは、そのままフロントからGeminiを直接叩く
  }

  return generateWeeklyMenuWithGemini(profile, availableRecipes);
};

const suggestRecipesFromFridgeWithGemini = async (ingredients: string[], availableRecipes?: Recipe[]): Promise<Recipe[]> => {
  // CSVから読み込んだレシピがある場合は、その中から検索
  if (availableRecipes && availableRecipes.length > 0) {
    console.log(`[suggestRecipesFromFridge] Searching in ${availableRecipes.length} CSV recipes for ingredients: ${ingredients.join(', ')}`);
    
    // 食材名のマッピング（より柔軟な検索のため）
    const ingredientMappings: Record<string, string[]> = {
      '豚肉': ['豚', 'ポーク', 'pork', 'butaniku'],
      '鶏肉': ['鶏', 'チキン', 'chicken', 'toriniku'],
      '卵': ['たまご', '玉子', 'egg', 'tamago'],
      '魚': ['さかな', 'fish', 'sakana'],
      '野菜': ['やさい', 'vegetable', 'yasai'],
      '麺': ['めん', 'noodle', 'men'],
      'ごはん': ['ご飯', 'rice', 'gohan'],
      'レンチン': ['電子レンジ', 'microwave'],
    };
    
    // 食材名を含むレシピを検索（より柔軟なマッチング）
    const matchingRecipes = availableRecipes.filter(recipe => {
      // 検索食材を正規化（小文字、空白削除）
      const normalizedIngredients = ingredients.map(ing => {
        const trimmed = ing.toLowerCase().trim();
        // マッピングがあれば展開
        const mapped = ingredientMappings[ing] || [];
        return [trimmed, ...mapped.map(m => m.toLowerCase())];
      }).flat();
      
      // レシピ名に食材が含まれているか
      const nameMatch = normalizedIngredients.some(ing => {
        const recipeNameLower = recipe.name.toLowerCase();
        return recipeNameLower.includes(ing) || 
               ing.includes(recipeNameLower) ||
               recipeNameLower.split(/[のと・]/).some(part => part.includes(ing) || ing.includes(part));
      });
      
      // 材料リストに食材が含まれているか（部分一致も含む）
      const ingredientMatch = normalizedIngredients.some(ing => 
        recipe.ingredients.some(recipeIng => {
          const recipeIngName = recipeIng.name.toLowerCase();
          return recipeIngName.includes(ing) || 
                 ing.includes(recipeIngName) ||
                 recipeIngName.split(/[、,・のと]/).some(part => {
                   const trimmedPart = part.trim();
                   return trimmedPart.includes(ing) || ing.includes(trimmedPart);
                 });
        })
      );
      
      // タグに食材が含まれているか
      const tagMatch = normalizedIngredients.some(ing => 
        recipe.tags.some(tag => {
          const tagLower = tag.toLowerCase();
          return tagLower.includes(ing) || ing.includes(tagLower);
        })
      );
      
      // 説明文に食材が含まれているか
      const descriptionMatch = normalizedIngredients.some(ing => 
        recipe.description.toLowerCase().includes(ing)
      );
      
      return nameMatch || ingredientMatch || tagMatch || descriptionMatch;
    });
    
    console.log(`[suggestRecipesFromFridge] Found ${matchingRecipes.length} matching recipes`);
    
    // マッチ度でソート（レシピ名に完全一致するものを優先）
    const scoredRecipes = matchingRecipes.map(recipe => {
      let score = 0;
      const recipeNameLower = recipe.name.toLowerCase();
      
      ingredients.forEach(ing => {
        const ingLower = ing.toLowerCase();
        const normalizedIngs = [ingLower, ...(ingredientMappings[ing] || []).map(m => m.toLowerCase())];
        
        normalizedIngs.forEach(normalizedIng => {
          // レシピ名に完全一致
          if (recipeNameLower === normalizedIng) score += 10;
          // レシピ名に含まれる
          else if (recipeNameLower.includes(normalizedIng)) score += 5;
          // 材料に含まれる
          if (recipe.ingredients.some(ri => ri.name.toLowerCase().includes(normalizedIng))) score += 3;
          // タグに含まれる
          if (recipe.tags.some(tag => tag.toLowerCase().includes(normalizedIng))) score += 2;
        });
      });
      
      return { recipe, score };
    });
    
    // スコア順にソートして最大10件まで返す
    const results = scoredRecipes
      .sort((a, b) => b.score - a.score)
      .slice(0, 10)
      .map(item => item.recipe);
    
    console.log(`[suggestRecipesFromFridge] Returning ${results.length} CSV recipes:`, results.map(r => r.name));
    
    // CSVレシピが見つかった場合はそれを返す
    if (results.length > 0) {
      return results;
    }
    
    // CSVレシピが見つからない場合のみAIで生成
    console.log(`[suggestRecipesFromFridge] No CSV recipes found, generating with AI...`);
  }

  // CSVレシピがない場合、またはCSVレシピが見つからない場合はAIで生成（フォールバック）
  const ai = getClient();
  const prompt = `
    以下の食材を使って、簡単に作れる美味しいレシピを3つ提案してください。
    食材: ${ingredients.join(', ')}
    
    条件:
    - 忙しい人向けに、30分以内で作れるもの
    - 材料費が安いもの
    - 手順は簡潔に
    - 各レシピについて、それが「和食」「洋食」「中華」のどれに該当するか判定してください。
    - 画像は使用しないため、imageKeywordやimageKeyは設定しないでください。
  `;

   const recipeSchema = {
    type: Type.OBJECT,
    properties: {
      id: { type: Type.STRING },
      name: { type: Type.STRING },
      description: { type: Type.STRING },
      cookingTime: { type: Type.INTEGER },
      costPerServing: { type: Type.INTEGER },
      ingredients: { 
        type: Type.ARRAY, 
        items: {
            type: Type.OBJECT,
            properties: {
                name: { type: Type.STRING },
                amount: { type: Type.STRING },
            }
        } 
      },
      steps: { type: Type.ARRAY, items: { type: Type.STRING } },
      tags: { type: Type.ARRAY, items: { type: Type.STRING } },
      cuisineType: { type: Type.STRING, description: "和食, 洋食, or 中華" }
    }
  };

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: recipeSchema
      }
    }
  });

  const text = response.text;
  if (!text) return [];
  return JSON.parse(text) as Recipe[];
};

export const suggestRecipesFromFridge = async (ingredients: string[], availableRecipes?: Recipe[]): Promise<Recipe[]> => {
  if (import.meta.env.PROD) {
    const res = await fetch("/api/suggest-recipes-from-fridge", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ingredients, availableRecipes }),
    });

    if (!res.ok) {
      console.error("Failed to call /api/suggest-recipes-from-fridge", await res.text());
      throw new Error("レシピの検索に失敗しました（サーバーエラー）。");
    }

    return await res.json() as Recipe[];
  }

  // 開発時: APIがあれば優先的に使う
  try {
    const res = await fetch("/api/suggest-recipes-from-fridge", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ingredients, availableRecipes }),
    });
    if (res.ok) {
      return await res.json() as Recipe[];
    }
  } catch {
    // dev環境でAPIが無いときは、そのままフロントからGeminiを直接叩く
  }

  return suggestRecipesFromFridgeWithGemini(ingredients, availableRecipes);
};