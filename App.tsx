import React, { useState, useEffect, useCallback } from 'react';
import { UserProfile, WeeklyPlan, ViewState, Recipe } from './types';
import Layout from './components/Layout';
import Onboarding from './components/Onboarding';
import WeeklyMenu from './components/WeeklyMenu';
import RecipeDetail from './components/RecipeDetail';
import ShoppingList from './components/ShoppingList';
import TopScreen from './components/TopScreen';
import { generateWeeklyMenu } from './services/geminiService';
import { loadCsvFromUrl } from './services/csvService';

const App: React.FC = () => {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  // Default to TOP view initially
  const [view, setView] = useState<ViewState>(ViewState.TOP);
  const [weeklyPlan, setWeeklyPlan] = useState<WeeklyPlan | null>(null);
  const [isLoadingPlan, setIsLoadingPlan] = useState(false);
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [csvRecipes, setCsvRecipes] = useState<Recipe[]>([]);

  const generateMenu = useCallback(async (userProfile: UserProfile) => {
    if (!userProfile) {
      console.error('[App] Cannot generate menu: userProfile is null');
      return;
    }
    
    setIsLoadingPlan(true);
    try {
      console.log(`[App] Generating menu with ${csvRecipes.length} CSV recipes`);
      console.log('[App] User profile:', {
        familySize: userProfile.familySize,
        budgetPerWeek: userProfile.budgetPerWeek,
        isSeniorMode: userProfile.isSeniorMode
      });
      
      // CSVから読み込んだレシピを渡す（ない場合はundefinedでAIが全て生成）
      const plan = await generateWeeklyMenu(userProfile, csvRecipes.length > 0 ? csvRecipes : undefined);
      setWeeklyPlan(plan);
      console.log(`[App] Menu generated successfully: ${plan.menus.length} days`);
    } catch (e) {
      console.error("[App] Failed to generate menu", e);
      const error = e instanceof Error ? e : new Error(String(e));
      const errorMessage = error.message || "献立の作成に失敗しました。";
      
      // より詳細なエラーメッセージを表示
      let userMessage = "献立の作成に失敗しました。\n\n";
      
      if (error.message.includes('API_KEY') || error.message.includes('api key') || error.message.includes('VITE_API_KEY')) {
        userMessage += "原因: APIキーが設定されていません。\n\n";
        userMessage += "対処法:\n";
        userMessage += "1. プロジェクトのルートに .env ファイルを作成\n";
        userMessage += "2. VITE_API_KEY=your_gemini_api_key を追加\n";
        userMessage += "3. アプリを再起動してください";
      } else if (error.message.includes('CSV') || error.message.includes('レシピ')) {
        userMessage += `原因: ${error.message}\n\n`;
        userMessage += "対処法: recipes.csvファイルが正しく配置されているか確認してください";
      } else {
        userMessage += `エラー詳細: ${errorMessage}\n\n`;
        userMessage += "ブラウザのコンソール（F12）で詳細を確認してください";
      }
      
      userMessage += "\n\nもう一度お試しください。";
      alert(userMessage);
    } finally {
      setIsLoadingPlan(false);
    }
  }, [csvRecipes]);

  // Load profile and CSV recipes from local storage and recipes.csv on mount
  useEffect(() => {
    const savedProfile = localStorage.getItem('userProfile');
    let loadedProfile: UserProfile | null = null;
    
    if (savedProfile) {
      try {
        loadedProfile = JSON.parse(savedProfile);
        setProfile(loadedProfile);
        setView(ViewState.DASHBOARD);
      } catch (e) {
        console.error('Failed to parse saved profile:', e);
        setView(ViewState.TOP);
      }
    } else {
      // If no profile, ensure we are on TOP screen
      setView(ViewState.TOP);
    }
    
    // Load recipes.csv automatically
    const loadRecipesCsv = async () => {
      try {
        console.log('[App] Loading recipes.csv...');
        // CSVファイルのパス（publicフォルダ内のファイルはルートパスでアクセス可能）
        const recipes = await loadCsvFromUrl('/recipes.csv');
        if (recipes.length > 0) {
          setCsvRecipes(recipes);
          localStorage.setItem('csvRecipes', JSON.stringify(recipes));
          console.log(`[App] Loaded ${recipes.length} recipes from recipes.csv`);
          // デバッグ: 最初のレシピのimage_pathを確認
          if (import.meta.env.DEV && recipes[0]) {
            console.log('[App] Sample recipe:', {
              name: recipes[0].name,
              image_path: recipes[0].image_path,
              imageKey: recipes[0].imageKey,
              tags: recipes[0].tags,
              cuisineType: recipes[0].cuisineType
            });
          }
        } else {
          console.warn('[App] recipes.csv is empty or no recipes found');
        }
      } catch (error) {
        console.error('[App] Failed to load recipes.csv:', error);
        // Fallback to localStorage if recipes.csv doesn't exist
        const savedRecipes = localStorage.getItem('csvRecipes');
        if (savedRecipes) {
          try {
            const parsed = JSON.parse(savedRecipes);
            setCsvRecipes(parsed);
            console.log(`[App] Loaded ${parsed.length} recipes from localStorage`);
          } catch (e) {
            console.error('[App] Failed to load CSV recipes from localStorage:', e);
          }
        } else {
          console.warn('[App] No CSV recipes found. AI will generate all recipes.');
        }
      }
    };
    
    loadRecipesCsv();
  }, []);

  // CSVレシピが読み込まれた後、プロファイルがある場合は献立を自動生成
  useEffect(() => {
    if (profile && !weeklyPlan) {
      // CSVレシピの読み込みが完了したら献立を生成（初回のみ）
      const timer = setTimeout(() => {
        console.log('[App] Auto-generating menu after CSV load...');
        generateMenu(profile);
      }, 1000);
      
      return () => clearTimeout(timer);
    }
  }, [profile, csvRecipes.length, generateMenu, weeklyPlan]);

  // Save profile and move to dashboard
  const handleProfileComplete = (newProfile: UserProfile) => {
    setProfile(newProfile);
    localStorage.setItem('userProfile', JSON.stringify(newProfile));
    setView(ViewState.DASHBOARD);
    generateMenu(newProfile);
  };

  const handleSelectRecipe = (recipe: Recipe) => {
    setSelectedRecipe(recipe);
    setView(ViewState.RECIPE_DETAIL);
  };

  const handleStartApp = () => {
    setView(ViewState.ONBOARDING);
  };

  const renderContent = () => {
    if (!profile && view !== ViewState.TOP) return <Onboarding onComplete={handleProfileComplete} />;

    switch (view) {
      case ViewState.TOP:
        return <TopScreen onStart={handleStartApp} />;
      case ViewState.DASHBOARD:
        return (
          <WeeklyMenu 
            plan={weeklyPlan} 
            isLoading={isLoadingPlan} 
            onRegenerate={() => generateMenu(profile!)} 
            onSelectRecipe={handleSelectRecipe}
            isSeniorMode={profile!.isSeniorMode}
            csvRecipes={csvRecipes}
          />
        );
      case ViewState.SHOPPING:
        return <ShoppingList plan={weeklyPlan} isSeniorMode={profile!.isSeniorMode} />;
      case ViewState.RECIPE_DETAIL:
        if (!selectedRecipe) return <div>レシピが見つかりません</div>;
        return (
          <RecipeDetail 
            recipe={selectedRecipe} 
            onBack={() => setView(ViewState.DASHBOARD)}
            isSeniorMode={profile!.isSeniorMode}
          />
        );
      case ViewState.FAVORITES:
        return (
            <div className="text-center py-10 text-stone-500">
                <h2 className="text-xl font-bold mb-2">お気に入り</h2>
                <p>まだ保存されたレシピはありません。</p>
            </div>
        );
      case ViewState.PROFILE:
        return <Onboarding onComplete={handleProfileComplete} initialProfile={profile || undefined} />;
      case ViewState.ONBOARDING:
        return <Onboarding onComplete={handleProfileComplete} initialProfile={profile || undefined} />;
      default:
        return <Onboarding onComplete={handleProfileComplete} />;
    }
  };

  // Views that don't need the main layout (Header/Bottom Nav)
  if (view === ViewState.TOP || (view === ViewState.ONBOARDING && !profile)) {
     return renderContent();
  }

  // For everything else (including editing profile via bottom tab), use Layout
  return (
    <Layout 
      currentView={view === ViewState.RECIPE_DETAIL ? ViewState.DASHBOARD : view} 
      onChangeView={setView}
      isSeniorMode={profile?.isSeniorMode || false}
    >
      {renderContent()}
    </Layout>
  );
};

export default App;