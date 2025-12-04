// 料理の画像URLを生成するサービス

// キーワード別の画像マッピング
const KEYWORD_IMAGES: Record<string, string> = {
  // 肉料理
  'chicken': 'https://images.unsplash.com/photo-1598103442097-8b74394b95c6?w=800&q=80',
  'fried chicken': 'https://images.unsplash.com/photo-1562967914-608f82629710?w=800&q=80',
  'teriyaki': 'https://images.unsplash.com/photo-1598103442097-8b74394b95c6?w=800&q=80',
  'pork': 'https://images.unsplash.com/photo-1544025162-d76694265947?w=800&q=80',
  'ginger pork': 'https://images.unsplash.com/photo-1544025162-d76694265947?w=800&q=80',
  'beef': 'https://images.unsplash.com/photo-1432139555190-58524dae6a55?w=800&q=80',
  'steak': 'https://images.unsplash.com/photo-1432139555190-58524dae6a55?w=800&q=80',
  'hamburger': 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=800&q=80',
  'meatball': 'https://images.unsplash.com/photo-1529042410759-befb1204b468?w=800&q=80',
  'grilled': 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800&q=80',

  // 魚料理
  'salmon': 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?w=800&q=80',
  'fish': 'https://images.unsplash.com/photo-1510130387422-82bed34b37e9?w=800&q=80',
  'mackerel': 'https://images.unsplash.com/photo-1510130387422-82bed34b37e9?w=800&q=80',
  'sashimi': 'https://images.unsplash.com/photo-1579584425555-c3ce17fd4351?w=800&q=80',
  'sushi': 'https://images.unsplash.com/photo-1579584425555-c3ce17fd4351?w=800&q=80',
  'shrimp': 'https://images.unsplash.com/photo-1565680018434-b513d5e5fd47?w=800&q=80',
  'seafood': 'https://images.unsplash.com/photo-1565680018434-b513d5e5fd47?w=800&q=80',

  // 麺・ご飯
  'pasta': 'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?w=800&q=80',
  'spaghetti': 'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?w=800&q=80',
  'ramen': 'https://images.unsplash.com/photo-1552611052-33e04de081de?w=800&q=80',
  'noodle': 'https://images.unsplash.com/photo-1552611052-33e04de081de?w=800&q=80',
  'udon': 'https://images.unsplash.com/photo-1618841557871-b4664fbf0cb3?w=800&q=80',
  'soba': 'https://images.unsplash.com/photo-1519984388953-d2406bc725e1?w=800&q=80',
  'curry': 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=800&q=80',
  'rice': 'https://images.unsplash.com/photo-1536304993881-ff6e9eefa2a6?w=800&q=80',
  'fried rice': 'https://images.unsplash.com/photo-1617093727343-374698b1b08d?w=800&q=80',
  'rice bowl': 'https://images.unsplash.com/photo-1547592180-85f173990554?w=800&q=80',
  'donburi': 'https://images.unsplash.com/photo-1547592180-85f173990554?w=800&q=80',

  // スープ・汁物
  'miso': 'https://images.unsplash.com/photo-1617196034796-73dfa7b1fd56?w=800&q=80',
  'miso soup': 'https://images.unsplash.com/photo-1617196034796-73dfa7b1fd56?w=800&q=80',
  'soup': 'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=800&q=80',
  'stew': 'https://images.unsplash.com/photo-1534939561126-855b8675edd7?w=800&q=80',

  // 野菜・副菜
  'salad': 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&q=80',
  'vegetable': 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=800&q=80',
  'stir fry': 'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=800&q=80',
  'tofu': 'https://images.unsplash.com/photo-1546069901-5ec6a79120b0?w=800&q=80',
  'egg': 'https://images.unsplash.com/photo-1525351484163-7529414344d8?w=800&q=80',
  'omelette': 'https://images.unsplash.com/photo-1525351484163-7529414344d8?w=800&q=80',
  'spinach': 'https://images.unsplash.com/photo-1576045057995-568f588f82fb?w=800&q=80',
  'pickled': 'https://images.unsplash.com/photo-1622205313162-be1d5712a43f?w=800&q=80',

  // 中華
  'gyoza': 'https://images.unsplash.com/photo-1563245372-f21724e3856d?w=800&q=80',
  'dumpling': 'https://images.unsplash.com/photo-1563245372-f21724e3856d?w=800&q=80',
  'mapo': 'https://images.unsplash.com/photo-1585032226651-759b368d7246?w=800&q=80',
  'chinese': 'https://images.unsplash.com/photo-1585032226651-759b368d7246?w=800&q=80',
  'spring roll': 'https://images.unsplash.com/photo-1548507126-2baec6936946?w=800&q=80',

  // 和食
  'tempura': 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?w=800&q=80',
  'japanese': 'https://images.unsplash.com/photo-1580822184713-fc5400e7fe10?w=800&q=80',
  'simmered': 'https://images.unsplash.com/photo-1617196034796-73dfa7b1fd56?w=800&q=80',
  'nimono': 'https://images.unsplash.com/photo-1617196034796-73dfa7b1fd56?w=800&q=80',

  // 洋食
  'gratin': 'https://images.unsplash.com/photo-1518133835878-5a93cc3f89e5?w=800&q=80',
  'cream': 'https://images.unsplash.com/photo-1518133835878-5a93cc3f89e5?w=800&q=80',
  'western': 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&q=80',
};

// 料理タイプ別のデフォルト画像
const CUISINE_DEFAULT: Record<string, string> = {
  '和食': 'https://images.unsplash.com/photo-1580822184713-fc5400e7fe10?w=800&q=80',
  '洋食': 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&q=80',
  '中華': 'https://images.unsplash.com/photo-1585032226651-759b368d7246?w=800&q=80',
};

// デフォルト画像
const DEFAULT_IMAGE = 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=800&q=80';

/**
 * imageKeywordから最適な画像を検索
 */
function findBestImage(imageKeyword: string): string | null {
  const keyword = imageKeyword.toLowerCase();
  
  // 完全一致
  if (KEYWORD_IMAGES[keyword]) {
    return KEYWORD_IMAGES[keyword];
  }
  
  // 部分一致（キーワードに含まれているか）
  for (const [key, url] of Object.entries(KEYWORD_IMAGES)) {
    if (keyword.includes(key) || key.includes(keyword)) {
      return url;
    }
  }
  
  // 単語単位で検索
  const words = keyword.split(/\s+/);
  for (const word of words) {
    if (word.length < 3) continue; // 短すぎる単語はスキップ
    for (const [key, url] of Object.entries(KEYWORD_IMAGES)) {
      if (key.includes(word) || word.includes(key)) {
        return url;
      }
    }
  }
  
  return null;
}

/**
 * 料理の画像URLを取得
 * @param dishName 料理名（フォールバック用）
 * @param cuisineType 料理タイプ（和食/洋食/中華）
 * @param imageKeyword AIが生成した画像検索キーワード
 */
export function getRecipeImageUrl(
  dishName: string, 
  cuisineType?: string,
  _width: number = 400, 
  _height: number = 300,
  imageKeyword?: string
): string {
  // 1. AIが生成したimageKeywordから画像を検索
  if (imageKeyword) {
    const found = findBestImage(imageKeyword);
    if (found) return found;
  }
  
  // 2. 料理名から検索
  const foundFromName = findBestImage(dishName);
  if (foundFromName) return foundFromName;
  
  // 3. 料理タイプのデフォルト画像
  if (cuisineType && CUISINE_DEFAULT[cuisineType]) {
    return CUISINE_DEFAULT[cuisineType];
  }
  
  // 4. デフォルト
  return DEFAULT_IMAGE;
}

/**
 * 代替の画像URL
 */
export function getFallbackImageUrl(): string {
  return DEFAULT_IMAGE;
}
