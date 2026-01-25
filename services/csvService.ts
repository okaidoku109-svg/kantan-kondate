import { Recipe, Ingredient } from '../types';

/**
 * CSVファイルを読み込んでRecipe配列に変換する
 * 2つの形式に対応:
 * 1. シンプル形式: 名前, 説明, 調理時間, 費用, 材料名（カンマ区切り）, 材料量（カンマ区切り）, 手順（カンマ区切り）, タグ（カンマ区切り）, ジャンル, 画像キー, 画像キーワード
 * 2. recipes.csv形式: recipe_ID, recipe_name_romaji, recipe_name_ja, type, genre, main_category, servings, cook_time_min, cost_yen, ingredients_list, steps_list, image_prompt, image_filename, image_path, ...
 */
export async function parseCsvToRecipes(csvText: string): Promise<Recipe[]> {
  const lines = csvText.split('\n').filter(line => line.trim() !== '');
  
  if (lines.length === 0) {
    return [];
  }
  
  // ヘッダー行を確認
  const header = lines[0].toLowerCase();
  const isRecipesCsvFormat = header.includes('recipe_id') || header.includes('recipe_name_ja');
  
  // ヘッダー行をスキップ
  const startIndex = 1;
  
  const recipes: Recipe[] = [];
  
  for (let i = startIndex; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim()) continue;
    
    try {
      // CSVのパース（カンマ区切り、ダブルクォートで囲まれた値に対応）
      const values = parseCsvLine(line);
      
      if (values.length < 4) {
        console.warn(`行 ${i + 1} のデータが不完全です: ${line}`);
        continue;
      }
      
      let recipe: Recipe;
      
      if (isRecipesCsvFormat) {
        // recipes.csv形式のパース
        // recipe_ID, recipe_name_romaji, recipe_name_ja, type, genre, main_category, servings, cook_time_min, cost_yen, ingredients_list, steps_list, image_prompt, image_filename, image_path, ...
        const name = values[2]?.trim() || ''; // recipe_name_ja
        const type = values[3]?.trim() || ''; // type (main, side, soup)
        const genre = values[4]?.trim() || '和食'; // genre
        const cookingTime = parseInt(values[7]?.trim() || '30', 10); // cook_time_min
        const costPerServing = parseInt(values[8]?.trim() || '500', 10); // cost_yen
        const ingredientsList = values[9]?.trim() || ''; // ingredients_list
        const stepsList = values[10]?.trim() || ''; // steps_list
        const imagePrompt = values[11]?.trim() || ''; // image_prompt
        const imageFilename = values[12]?.trim() || ''; // image_filename
        const imagePath = values[13]?.trim() || ''; // image_path
        
        // 画像キーの設定（image_pathがあればそれを使用、なければimage_filename）
        const imageKey = imagePath || imageFilename;
        
        if (import.meta.env.DEV && i < 5) {
          console.log(`[CSV Parser] Recipe ${i}: name="${name}", imagePath="${imagePath}", imageFilename="${imageFilename}", imageKey="${imageKey}"`);
        }
        
        // 材料のパース（"材料名:量" または "材料名" 形式）
        const ingredientStrings = ingredientsList.split(',').map(s => s.trim()).filter(s => s);
        const ingredients: Ingredient[] = ingredientStrings.map(ingStr => {
          if (ingStr.includes(':')) {
            const [name, amount] = ingStr.split(':').map(s => s.trim());
            return { name: name || '', amount: amount || '' };
          } else {
            return { name: ingStr, amount: '' };
          }
        });
        
        // 手順のパース
        let steps = stepsList.split(',').map(s => s.trim()).filter(s => s) || [];
        if (steps.length === 0) {
          steps = ['材料を準備する', '調理する', '盛り付けて完成'];
        }
        
        // タグの設定（typeとmain_categoryから）
        const mainCategory = values[5]?.trim() || '';
        const tags: string[] = [];
        if (type === 'main') tags.push('主菜');
        if (type === 'side') tags.push('副菜');
        if (type === 'soup') tags.push('汁物');
        if (mainCategory) tags.push(mainCategory);
        
        // IDを生成
        const recipeId = values[0]?.trim() || `recipe_${i}`;
        const id = `recipe_${recipeId}`;
        
        // ジャンルの変換
        let cuisineType = genre;
        if (genre === '和食' || genre === 'Japanese') cuisineType = '和食';
        else if (genre === '洋食' || genre === 'Western') cuisineType = '洋食';
        else if (genre === '中華' || genre === 'Chinese') cuisineType = '中華';
        
        recipe = {
          id,
          name,
          description: `${type === 'main' ? '主菜' : type === 'side' ? '副菜' : '汁物'}: ${name}`,
          cookingTime,
          costPerServing,
          ingredients,
          steps,
          tags,
          cuisineType,
          imageKey: imageKey,
          imageKeyword: imagePrompt,
          image_path: imagePath || imageFilename // スプレッドシートのimage_pathを直接使用可能にする
        };
      } else {
        // シンプル形式のパース
        const name = values[0]?.trim() || '';
        const description = values[1]?.trim() || '';
        const cookingTime = parseInt(values[2]?.trim() || '30', 10);
        const costPerServing = parseInt(values[3]?.trim() || '500', 10);
        
        // 材料のパース
        const ingredientNames = values[4]?.split(',').map(s => s.trim()).filter(s => s) || [];
        const ingredientAmounts = values[5]?.split(',').map(s => s.trim()).filter(s => s) || [];
        const ingredients: Ingredient[] = ingredientNames.map((name, idx) => ({
          name,
          amount: ingredientAmounts[idx] || ''
        }));
        
        // 手順のパース（空の場合はデフォルトの手順を追加）
        let steps = values[6]?.split(',').map(s => s.trim()).filter(s => s) || [];
        if (steps.length === 0) {
          steps = ['材料を準備する', '調理する', '盛り付けて完成'];
        }
        
        // タグのパース
        const tags = values[7]?.split(',').map(s => s.trim()).filter(s => s) || [];
        
        // ジャンル
        const cuisineType = values[8]?.trim() || '和食';
        
        // 画像キー
        const imageKey = values[9]?.trim() || '';
        
        // 画像キーワード
        const imageKeyword = values[10]?.trim() || '';
        
        // IDを生成（名前から）
        const id = `recipe_${i}_${name.replace(/[^a-zA-Z0-9]/g, '_')}`;
        
        recipe = {
          id,
          name,
          description,
          cookingTime,
          costPerServing,
          ingredients,
          steps,
          tags,
          cuisineType,
          imageKey,
          imageKeyword
        };
      }
      
      recipes.push(recipe);
    } catch (error) {
      console.error(`行 ${i + 1} のパースエラー:`, error);
      console.error(`行の内容: ${line}`);
    }
  }
  
  return recipes;
}

/**
 * CSV行をパース（ダブルクォートで囲まれた値に対応）
 */
function parseCsvLine(line: string): string[] {
  const values: string[] = [];
  let current = '';
  let inQuotes = false;
  
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        // エスケープされたダブルクォート
        current += '"';
        i++;
      } else {
        // クォートの開始/終了
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      // カンマで区切る（クォート外の場合のみ）
      values.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  
  // 最後の値を追加
  values.push(current);
  
  return values;
}

/**
 * CSVファイルを読み込む
 */
export async function loadCsvFile(file: File): Promise<Recipe[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = async (e) => {
      try {
        const text = e.target?.result as string;
        const recipes = await parseCsvToRecipes(text);
        resolve(recipes);
      } catch (error) {
        reject(error);
      }
    };
    
    reader.onerror = () => {
      reject(new Error('ファイルの読み込みに失敗しました'));
    };
    
    reader.readAsText(file, 'UTF-8');
  });
}

/**
 * URLからCSVファイルを読み込む（publicフォルダ内のファイル用）
 */
export async function loadCsvFromUrl(url: string): Promise<Recipe[]> {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to fetch CSV: ${response.statusText}`);
    }
    const text = await response.text();
    return await parseCsvToRecipes(text);
  } catch (error) {
    console.error('Failed to load CSV from URL:', error);
    throw error;
  }
}

/**
 * レシピデータをCSV形式にエクスポート
 */
export function exportRecipesToCsv(recipes: Recipe[]): string {
  const header = '名前,説明,調理時間,費用,材料名,材料量,手順,タグ,ジャンル,画像キー,画像キーワード';
  const lines = [header];
  
  for (const recipe of recipes) {
    const ingredientNames = recipe.ingredients.map(ing => ing.name).join(',');
    const ingredientAmounts = recipe.ingredients.map(ing => ing.amount).join(',');
    const steps = recipe.steps.join(',');
    const tags = recipe.tags.join(',');
    
    const line = [
      recipe.name,
      recipe.description,
      recipe.cookingTime.toString(),
      recipe.costPerServing.toString(),
      ingredientNames,
      ingredientAmounts,
      steps,
      tags,
      recipe.cuisineType || '和食',
      recipe.imageKey || '',
      recipe.imageKeyword || ''
    ].map(value => {
      // カンマや改行が含まれる場合はダブルクォートで囲む
      if (value.includes(',') || value.includes('\n') || value.includes('"')) {
        return `"${value.replace(/"/g, '""')}"`;
      }
      return value;
    }).join(',');
    
    lines.push(line);
  }
  
  return lines.join('\n');
}

