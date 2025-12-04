import { GoogleGenAI, Type } from "@google/genai";
import { Recipe } from "../types";

const getServerClient = () => {
  const apiKey = (globalThis as any).process?.env?.GEMINI_API_KEY as string | undefined;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not defined on the server");
  }
  return new GoogleGenAI({ apiKey });
};

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  try {
    const ingredients = req.body?.ingredients as string[] | undefined;
    if (!ingredients || ingredients.length === 0) {
      res.status(400).json({ error: "Missing ingredients" });
      return;
    }

    const ai = getServerClient();

    const prompt = `
    以下の食材を使って、簡単に作れる美味しいレシピを3つ提案してください。
    食材: ${ingredients.join(", ")}
    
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
              amount: { type: Type.STRING }
            }
          }
        },
        steps: { type: Type.ARRAY, items: { type: Type.STRING } },
        tags: { type: Type.ARRAY, items: { type: Type.STRING } },
        cuisineType: {
          type: Type.STRING,
          description: "和食, 洋食, or 中華"
        },
        imageKeyword: {
          type: Type.STRING,
          description:
            "English keyword for image search, e.g. 'fried rice', 'miso soup'"
        }
      }
    };

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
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
    if (!text) {
      res.status(200).json([]);
      return;
    }

    const recipes = JSON.parse(text) as Recipe[];
    res.status(200).json(recipes);
  } catch (error: any) {
    console.error("Error in suggest-recipes-from-fridge API:", error);
    res.status(500).json({ error: "Failed to suggest recipes" });
  }
}


