// 画面の状態
export enum ViewState {
  TOP = 'TOP',
  ONBOARDING = 'ONBOARDING',
  DASHBOARD = 'DASHBOARD',
  SHOPPING = 'SHOPPING',
  RECIPE_DETAIL = 'RECIPE_DETAIL',
  FAVORITES = 'FAVORITES',
  PROFILE = 'PROFILE'
}

// ユーザープロファイル
export interface UserProfile {
  familySize: number;
  userGender: string;
  userAgeGroup: string;
  childAgeGroup: string;
  childGender: string;
  allergies: string;
  dislikes: string;
  budgetPerWeek: number;
  isSeniorMode: boolean;
}

// 料理のジャンル
export type CuisineType = '和食' | '洋食' | '中華';

// 材料
export interface Ingredient {
  name: string;
  amount: string;
}

// レシピ（1品の料理）
export interface Recipe {
  id: string;
  name: string;
  description: string;
  cookingTime: number;
  costPerServing: number;
  imageKey: string;        // ← 画像マッピング用のキー（例: "miso_soup", "grilled_salmon"）
  ingredients: Ingredient[];
  steps: string[];
  tags: string[];
  isFavorite?: boolean;
  cuisineType?: string;
  imageKeyword?: string;   // ← Unsplash API用の画像検索キーワード（英語）
  image_path?: string;     // ← スプレッドシートのimage_path（例: "/images/recipe_1.png"）
}

// 1日の献立
export interface DailyMenu {
  day: string;
  cuisineType: CuisineType;
  mainDish: Recipe;
  sideDish: Recipe;
  soup: Recipe;
}

// 週間献立
export interface WeeklyPlan {
  menus: DailyMenu[];
}
