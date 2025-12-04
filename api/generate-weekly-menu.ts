import { GoogleGenAI, Type } from "@google/genai";
import { UserProfile, WeeklyPlan } from "../types";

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
    const profile = req.body?.profile as UserProfile | undefined;
    if (!profile) {
      res.status(400).json({ error: "Missing profile" });
      return;
    }

    const ai = getServerClient();

    const seniorInstruction = profile.isSeniorMode
      ? "シニア向けに、和食中心で消化に良く、塩分控えめな健康的なメニューにしてください。文字は読みやすく簡潔に。"
      : "";

    const childInstruction =
      profile.childAgeGroup !== "none"
        ? `子供（${
            profile.childAgeGroup === "infant"
              ? "幼児"
              : profile.childAgeGroup === "elementary"
              ? "小学生"
              : "中高生"
          }・${
            profile.childGender === "boy"
              ? "男の子"
              : profile.childGender === "girl"
              ? "女の子"
              : ""
          }）も喜ぶ、栄養バランスの良いメニューにしてください。`
        : "";

    const allergyInstruction = profile.allergies
      ? `以下の食材は絶対に使用しないでください: ${profile.allergies}`
      : "";

    const dislikeInstruction = profile.dislikes
      ? `以下の食材は苦手なので、なるべく避けてください: ${profile.dislikes}`
      : "";

    const userInstruction = `利用者（${
      profile.userAgeGroup
    }・${
      profile.userGender === "male"
        ? "男性"
        : profile.userGender === "female"
        ? "女性"
        : ""
    }）と家族構成（${profile.familySize}人）に合わせた適量で提案してください。`;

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
        amount: { type: Type.STRING }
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
        imageKeyword: {
          type: Type.STRING,
          description:
            "English keyword for image search, e.g. 'grilled salmon', 'miso soup'"
        }
      }
    };

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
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
                  cuisineType: {
                    type: Type.STRING,
                    description: "和食, 洋食, or 中華"
                  },
                  mainDish: recipeSchema,
                  sideDish: recipeSchema,
                  soup: recipeSchema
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
    res.status(200).json(plan);
  } catch (error: any) {
    console.error("Error in generate-weekly-menu API:", error);
    res.status(500).json({ error: "Failed to generate weekly menu" });
  }
}


