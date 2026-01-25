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

  // Load profile and CSV recipes from local storage and recipes.csv on mount
  useEffect(() => {
    const savedProfile = localStorage.getItem('userProfile');
    if (savedProfile) {
      setProfile(JSON.parse(savedProfile));
      setView(ViewState.DASHBOARD);
    } else {
      // If no profile, ensure we are on TOP screen
      setView(ViewState.TOP);
    }
    
    // Load recipes.csv automatically
    const loadRecipesCsv = async () => {
      try {
        // CSVファイルのパス（publicフォルダ内のファイルはルートパスでアクセス可能）
        const recipes = await loadCsvFromUrl('/recipes.csv');
        if (recipes.length > 0) {
          setCsvRecipes(recipes);
          localStorage.setItem('csvRecipes', JSON.stringify(recipes));
          console.log(`Loaded ${recipes.length} recipes from recipes.csv`);
          // デバッグ: 最初のレシピのimage_pathを確認
          if (import.meta.env.DEV && recipes[0]) {
            console.log('Sample recipe:', {
              name: recipes[0].name,
              image_path: recipes[0].image_path,
              imageKey: recipes[0].imageKey
            });
          }
        }
      } catch (error) {
        console.error('Failed to load recipes.csv:', error);
        // Fallback to localStorage if recipes.csv doesn't exist
        const savedRecipes = localStorage.getItem('csvRecipes');
        if (savedRecipes) {
          try {
            setCsvRecipes(JSON.parse(savedRecipes));
          } catch (e) {
            console.error('Failed to load CSV recipes from localStorage:', e);
          }
        }
      }
    };
    
    loadRecipesCsv();
  }, []);

  // Save profile and move to dashboard
  const handleProfileComplete = (newProfile: UserProfile) => {
    setProfile(newProfile);
    localStorage.setItem('userProfile', JSON.stringify(newProfile));
    setView(ViewState.DASHBOARD);
    generateMenu(newProfile);
  };


  const generateMenu = useCallback(async (userProfile: UserProfile) => {
    setIsLoadingPlan(true);
    try {
      // CSVから読み込んだレシピを渡す（ない場合はundefinedでAIが全て生成）
      const plan = await generateWeeklyMenu(userProfile, csvRecipes.length > 0 ? csvRecipes : undefined);
      setWeeklyPlan(plan);
    } catch (e) {
      console.error("Failed to generate menu", e);
      const errorMessage = e instanceof Error ? e.message : "献立の作成に失敗しました。";
      alert(errorMessage + "\nもう一度お試しください。");
    } finally {
      setIsLoadingPlan(false);
    }
  }, [csvRecipes]);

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