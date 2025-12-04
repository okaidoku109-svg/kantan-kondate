import { GoogleGenAI, Type } from "@google/genai";
import { UserProfile, WeeklyPlan, Recipe } from '../types';

// ★ フロントエンド直叩き用（開発モード専用）
const getClient = () => {
  const apiKey = import.meta.env.VITE_API_KEY;
  if (!apiKey) {
    throw new Error("VITE_API_KEY is not defined. Please create a .env file with VITE_API_KEY=your_api_key");
  }
  return new GoogleGenAI({ apiKey });
};

// 実際のGemini呼び出し（開発時のローカル専用）
const generateWeeklyMenuWithGemini = async (profile: UserProfile): Promise<WeeklyPlan> => {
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
    - 5日間の献立の中に、和食・洋食・中華をランダムに組み込んでください。（シニアモードの場合は和食を多めに）
    - 生成速度を優先するため、調理手順は3ステップ程度に要約し、説明は一言で簡潔にしてください。
    - 各日の 'cuisineType' フィールドには必ず「和食」「洋食」「中華」のいずれかを指定してください。
    - 1週間の中で同じ料理名がかぶりすぎないようにしてください。
    - 次に示す今週のテーマを参考に、できるだけ楽しく・飽きにくい献立にしてください: ${randomTheme}
    - 各料理の 'imageKeyword' フィールドには、その料理の画像検索に使える英語キーワードを入れてください。
      例: "grilled salmon", "miso soup with tofu", "chicken teriyaki", "vegetable stir fry"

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
 
  return JSON.parse(text) as WeeklyPlan;
};

// 本番・開発共通のエクスポート関数
export const generateWeeklyMenu = async (profile: UserProfile): Promise<WeeklyPlan> => {
  // 本番（Vercelなど）ではサーバーレスAPI経由で呼び出し → APIキーはサーバー側だけに保持
  if (import.meta.env.PROD) {
    const res = await fetch("/api/generate-weekly-menu", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profile }),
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
      body: JSON.stringify({ profile }),
    });
    if (res.ok) {
      return await res.json() as WeeklyPlan;
    }
  } catch {
    // dev環境でAPIが無いときは、そのままフロントからGeminiを直接叩く
  }

  return generateWeeklyMenuWithGemini(profile);
};

const suggestRecipesFromFridgeWithGemini = async (ingredients: string[]): Promise<Recipe[]> => {
  const ai = getClient();
  const prompt = `
    以下の食材を使って、簡単に作れる美味しいレシピを3つ提案してください。
    食材: ${ingredients.join(', ')}
    
    条件:
    - 忙しい人向けに、30分以内で作れるもの
    - 材料費が安いもの
    - 手順は簡潔に
    - 各レシピについて、それが「和食」「洋食」「中華」のどれに該当するか判定してください。
    - 各料理の 'imageKeyword' には、その料理の画像検索に使える英語キーワードを入れてください。
      例: "fried rice", "pork ginger", "chicken stir fry"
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
      cuisineType: { type: Type.STRING, description: "和食, 洋食, or 中華" },
      imageKeyword: { type: Type.STRING, description: "English keyword for image search, e.g. 'fried rice', 'miso soup'" }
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

export const suggestRecipesFromFridge = async (ingredients: string[]): Promise<Recipe[]> => {
  if (import.meta.env.PROD) {
    const res = await fetch("/api/suggest-recipes-from-fridge", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ingredients }),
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
      body: JSON.stringify({ ingredients }),
    });
    if (res.ok) {
      return await res.json() as Recipe[];
    }
  } catch {
    // dev環境でAPIが無いときは、そのままフロントからGeminiを直接叩く
  }

  return suggestRecipesFromFridgeWithGemini(ingredients);
};