// 料理の画像URLを生成するサービス

// Unsplash API設定（フォールバック用）
const UNSPLASH_ACCESS_KEY = import.meta.env.VITE_UNSPLASH_ACCESS_KEY;
const UNSPLASH_API_URL = 'https://api.unsplash.com/search/photos';

// ローカル画像のベースパス
const LOCAL_IMAGES_PATH = '/images';

// デバッグ用: 環境変数が正しく読み込まれているか確認（開発環境のみ）
if (import.meta.env.DEV) {
  console.log('Unsplash API Key loaded:', UNSPLASH_ACCESS_KEY ? 'Yes (hidden)' : 'No');
}

// 画像キャッシュ（同じキーワードで複数回検索するのを防ぐ）
const imageCache: Record<string, string> = {};

// AIで生成した検索キーワードのキャッシュ
const keywordCache: Record<string, string> = {};

/**
 * 料理名やimageKeyからローカル画像ファイル名を取得
 * 画像ファイル名の命名規則:
 * - 料理名をローマ字や英語に変換
 * - 例: "きゅうりとワカメの酢の物" → "cucumber_wakame_salad.jpg"
 */
function getLocalImageFileName(dishName: string, imageKey?: string): string | null {
  // imageKeyが指定されている場合はそれを優先
  if (imageKey && imageKey.trim()) {
    // imageKeyから拡張子を除いたファイル名を生成
    const fileName = imageKey.replace(/[^a-zA-Z0-9_]/g, '_').toLowerCase();
    return `${fileName}.jpg`;
  }

  // 料理名からファイル名を生成するマッピング
  const dishNameToFileName: Record<string, string> = {
    // よく使われる料理名のマッピング
    'きゅうりとワカメの酢の物': 'cucumber_wakame_salad.jpg',
    'きゅうりとわかめの酢の物': 'cucumber_wakame_salad.jpg',
    '味噌汁': 'miso_soup.jpg',
    'みそ汁': 'miso_soup.jpg',
    'から揚げ': 'fried_chicken.jpg',
    '唐揚げ': 'fried_chicken.jpg',
    '生姜焼き': 'ginger_pork.jpg',
    'しょうが焼き': 'ginger_pork.jpg',
    '照り焼き': 'teriyaki_chicken.jpg',
    'とんかつ': 'tonkatsu.jpg',
    'ハンバーグ': 'hamburger_steak.jpg',
    'チャーハン': 'fried_rice.jpg',
    'ラーメン': 'ramen.jpg',
    'うどん': 'udon.jpg',
    'そば': 'soba.jpg',
    'パスタ': 'pasta.jpg',
    'カレー': 'curry.jpg',
    'サラダ': 'salad.jpg',
    'サバの味噌煮': 'mackerel_miso.jpg',
    '焼き鮭': 'grilled_salmon.jpg',
    'エビフライ': 'fried_shrimp.jpg',
    '天ぷら': 'tempura.jpg',
    '餃子': 'gyoza.jpg',
    '麻婆豆腐': 'mapo_tofu.jpg',
    'ほうれん草のおひたし': 'boiled_spinach.jpg',
    'きんぴら': 'kinpira.jpg',
    'ナムル': 'namul.jpg',
  };

  // 完全一致をチェック
  if (dishNameToFileName[dishName]) {
    return dishNameToFileName[dishName];
  }

  // 部分一致をチェック
  for (const [key, fileName] of Object.entries(dishNameToFileName)) {
    if (dishName.includes(key)) {
      return fileName;
    }
  }

  return null;
}

/**
 * ローカル画像が存在するかチェック
 * 実際のファイル存在チェックはできないので、マッピングに基づいて判断
 */
export function getLocalImageUrl(dishName: string, imageKey?: string): string | null {
  if (!imageKey || !imageKey.trim()) {
    if (import.meta.env.DEV) {
      console.log(`[getLocalImageUrl] No imageKey provided for: "${dishName}"`);
    }
    return null;
  }
  
  const trimmedKey = imageKey.trim();
  
  // imageKeyが既にパスを含んでいる場合（/images/recipe_1.pngなど）
  if (trimmedKey.startsWith('/')) {
    if (import.meta.env.DEV) {
      console.log(`[getLocalImageUrl] Using full path: "${trimmedKey}"`);
    }
    return trimmedKey;
  }
  
  // imageKeyがファイル名のみの場合（recipe_1.pngなど）
  if (trimmedKey.includes('.')) {
    // 拡張子が既にある場合はそのまま使用
    const url = `${LOCAL_IMAGES_PATH}/${trimmedKey}`;
    if (import.meta.env.DEV) {
      console.log(`[getLocalImageUrl] Using filename: "${trimmedKey}" -> "${url}"`);
    }
    return url;
  }
  
  const fileName = getLocalImageFileName(dishName, imageKey);
  if (!fileName) {
    if (import.meta.env.DEV) {
      console.log(`[getLocalImageUrl] No filename found for: "${dishName}", imageKey: "${imageKey}"`);
    }
    return null;
  }
  
  // Viteではpublicフォルダのファイルはルートパスでアクセス可能
  const url = `${LOCAL_IMAGES_PATH}/${fileName}`;
  if (import.meta.env.DEV) {
    console.log(`[getLocalImageUrl] Using mapped filename: "${fileName}" -> "${url}"`);
  }
  return url;
}

/**
 * Unsplash APIから画像を検索
 * @param query 検索クエリ
 * @param cuisineType 料理タイプ（オプション、検索精度を上げるため）
 */
async function searchUnsplashImage(query: string, cuisineType?: string): Promise<string | null> {
  // キャッシュをチェック
  if (imageCache[query]) {
    return imageCache[query];
  }

  // APIキーがない場合はnullを返す
  if (!UNSPLASH_ACCESS_KEY) {
    console.warn('Unsplash API key is not set. Please set VITE_UNSPLASH_ACCESS_KEY in your .env file');
    return null;
  }

  try {
    // 日本語の料理名を英語に変換するための包括的なマッピング
    const dishNameMap: Record<string, string> = {
      // 汁物・スープ
      '味噌汁': 'miso soup',
      'みそ汁': 'miso soup',
      '味噌': 'miso soup',
      'スープ': 'soup',
      'コンソメスープ': 'consomme soup',
      '野菜スープ': 'vegetable soup',
      'コーンスープ': 'corn soup',
      'ポタージュ': 'potage soup',
      
      // ご飯・米料理
      'ご飯': 'rice',
      'ごはん': 'rice',
      '白米': 'white rice',
      'チャーハン': 'fried rice',
      'ピラフ': 'pilaf',
      'ドリア': 'doria',
      'リゾット': 'risotto',
      'おにぎり': 'onigiri rice ball',
      'お茶漬け': 'ochazuke',
      
      // 肉料理
      '鶏肉': 'chicken',
      'チキン': 'chicken',
      'から揚げ': 'fried chicken',
      '唐揚げ': 'fried chicken',
      '照り焼き': 'teriyaki chicken',
      'チキン照り焼き': 'chicken teriyaki',
      '親子丼': 'oyakodon chicken rice bowl',
      '豚肉': 'pork',
      'ポーク': 'pork',
      '生姜焼き': 'ginger pork',
      'しょうが焼き': 'ginger pork',
      'とんかつ': 'tonkatsu pork cutlet',
      '豚の角煮': 'braised pork',
      '牛肉': 'beef',
      'ビーフ': 'beef',
      'ステーキ': 'steak',
      'ハンバーグ': 'hamburger steak',
      'ハンバーガー': 'hamburger',
      '肉じゃが': 'nikujaga beef stew',
      'すき焼き': 'sukiyaki',
      'しゃぶしゃぶ': 'shabu shabu',
      
      // 魚料理
      '魚': 'fish',
      'サケ': 'salmon',
      'サーモン': 'salmon',
      '鮭': 'salmon',
      '焼き鮭': 'grilled salmon',
      'サバ': 'mackerel',
      '鯖': 'mackerel',
      'サバの味噌煮': 'mackerel miso',
      'マグロ': 'tuna',
      'ツナ': 'tuna',
      'エビ': 'shrimp',
      'えび': 'shrimp',
      '海老': 'shrimp',
      'エビフライ': 'fried shrimp',
      '刺身': 'sashimi',
      'さしみ': 'sashimi',
      '寿司': 'sushi',
      'すし': 'sushi',
      
      // 麺類
      'ラーメン': 'ramen',
      'うどん': 'udon',
      'そば': 'soba',
      'パスタ': 'pasta',
      'スパゲッティ': 'spaghetti',
      'ナポリタン': 'napolitan pasta',
      'カルボナーラ': 'carbonara',
      'ペペロンチーノ': 'peperoncino',
      
      // 野菜・副菜
      'サラダ': 'salad',
      '野菜': 'vegetable',
      '野菜炒め': 'stir fried vegetables',
      'ほうれん草': 'spinach',
      'ほうれん草のおひたし': 'boiled spinach',
      'きんぴら': 'kinpira',
      'ナムル': 'namul',
      'ピクルス': 'pickles',
      '漬物': 'pickled vegetables',
      // 酢の物・和え物
      'きゅうりとワカメの酢の物': 'cucumber wakame salad',
      'きゅうりとわかめの酢の物': 'cucumber wakame salad',
      'きゅうりの酢の物': 'cucumber vinegar salad',
      '酢の物': 'vinegar salad',
      'わかめ': 'wakame seaweed',
      'ワカメ': 'wakame seaweed',
      'きゅうり': 'cucumber',
      'ほうれん草の和え物': 'spinach salad',
      
      // 卵料理
      '卵': 'egg',
      'たまご': 'egg',
      '玉子': 'egg',
      '目玉焼き': 'fried egg',
      'オムレツ': 'omelette',
      '卵焼き': 'japanese omelette',
      '茶碗蒸し': 'chawanmushi',
      
      // 豆腐料理
      '豆腐': 'tofu',
      '冷やっこ': 'hiyayakko cold tofu',
      '麻婆豆腐': 'mapo tofu',
      
      // 揚げ物
      '天ぷら': 'tempura',
      'てんぷら': 'tempura',
      'フライ': 'fried',
      'コロッケ': 'croquette',
      'メンチカツ': 'menchi katsu',
      
      // 煮物
      '煮物': 'simmered dish',
      'にんじん': 'carrot',
      '大根': 'daikon radish',
      'じゃがいも': 'potato',
      '里芋': 'taro',
      
      // 中華料理
      '餃子': 'gyoza dumpling',
      'ぎょうざ': 'gyoza dumpling',
      '春巻き': 'spring roll',
      '麻婆': 'mapo',
      '回鍋肉': 'twice cooked pork',
      '酢豚': 'sweet and sour pork',
      'エビチリ': 'shrimp chili',
      '青椒肉絲': 'pepper steak',
      
      // カレー・シチュー
      'カレー': 'curry',
      'シチュー': 'stew',
      'ビーフシチュー': 'beef stew',
      'ハヤシライス': 'hayashi rice',
      
      // その他
      'グラタン': 'gratin',
      'ドリア': 'doria',
      'オムライス': 'omurice',
      'ハヤシライス': 'hayashi rice',
    };

    // 調理法のマッピング
    const cookingMethodMap: Record<string, string> = {
      '焼き': 'grilled',
      '焼': 'grilled',
      '炒め': 'stir fried',
      '炒': 'stir fried',
      '煮': 'simmered',
      '揚げ': 'fried',
      '蒸し': 'steamed',
      '蒸': 'steamed',
      '和え': 'dressed',
      '和': 'dressed',
    };

    // クエリを英語に変換
    let searchQuery = query.trim();
    let translated = false;

    // まず完全一致で料理名を検索
    for (const [jp, en] of Object.entries(dishNameMap)) {
      if (searchQuery === jp || searchQuery.includes(jp)) {
        searchQuery = en;
        translated = true;
        break;
      }
    }

    // 完全一致がない場合、部分一致で検索
    if (!translated) {
      for (const [jp, en] of Object.entries(dishNameMap)) {
        if (searchQuery.includes(jp)) {
          // 調理法も含まれている場合は組み合わせる
          let finalQuery = en;
          for (const [methodJp, methodEn] of Object.entries(cookingMethodMap)) {
            if (searchQuery.includes(methodJp) && !en.includes(methodEn)) {
              finalQuery = `${methodEn} ${en}`;
              break;
            }
          }
          searchQuery = finalQuery;
          translated = true;
          break;
        }
      }
    }

    // まだ翻訳されていない場合、主要なキーワードを抽出
    if (!translated) {
      // 日本語が含まれている場合は、料理タイプを追加
      const hasJapanese = /[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF]/.test(searchQuery);
      if (hasJapanese) {
        // 料理名の主要部分を抽出して検索
        searchQuery = searchQuery.replace(/[のをにがは]/g, ' ').trim();
        searchQuery = `${searchQuery} japanese food`;
      }
    }

    // 検索クエリが空の場合はnullを返す
    if (!searchQuery || searchQuery.trim() === '') {
      return null;
    }

    // クエリを小文字に変換してクリーンアップ
    searchQuery = searchQuery.toLowerCase().trim();

    // 料理タイプを検索クエリに追加（より正確な画像を取得するため）
    let finalQuery = searchQuery;
    if (cuisineType) {
      const cuisineMap: Record<string, string> = {
        '和食': 'japanese',
        '洋食': 'western',
        '中華': 'chinese',
      };
      const cuisineKeyword = cuisineMap[cuisineType];
      if (cuisineKeyword && !finalQuery.toLowerCase().includes(cuisineKeyword)) {
        finalQuery = `${cuisineKeyword} ${finalQuery}`;
      }
    }
    
    // "food"を追加して料理画像を確実に取得
    if (!finalQuery.toLowerCase().includes('food')) {
      finalQuery = `${finalQuery} food`;
    }
    
    // Unsplash APIを呼び出し（per_pageを3に増やして、より良い画像を選べるようにする）
    const apiUrl = `${UNSPLASH_API_URL}?query=${encodeURIComponent(finalQuery)}&per_page=3&orientation=landscape`;
    
    const response = await fetch(apiUrl, {
      headers: {
        'Authorization': `Client-ID ${UNSPLASH_ACCESS_KEY}`,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`Unsplash API error (${response.status}):`, errorText);
      // 401エラー（認証エラー）の場合は警告を出す
      if (response.status === 401) {
        console.warn('Unsplash API認証エラー: APIキーが正しくない可能性があります');
      }
      return null;
    }

    const data = await response.json();
    
    if (data.results && data.results.length > 0) {
      // 複数の結果から最も適切なものを選ぶ
      // スコアが高い順にソートされているので、最初の数個を評価
      for (let i = 0; i < Math.min(3, data.results.length); i++) {
        const result = data.results[i];
        if (result.urls && result.urls.regular) {
          // 最初の結果を使用（Unsplash APIは関連性の高い順にソート）
          const imageUrl = result.urls.regular || result.urls.small;
          if (imageUrl) {
            // キャッシュに保存
            imageCache[query] = imageUrl;
            if (import.meta.env.DEV && i > 0) {
              console.log(`Using result #${i + 1} for query: "${query}"`);
            }
            return imageUrl;
          }
        }
      }
    }

    return null;
  } catch (error) {
    // ネットワークエラーやその他のエラーをキャッチ
    console.error('Error fetching image from Unsplash:', error);
    if (error instanceof Error) {
      console.error('Error message:', error.message);
    }
    return null;
  }
}

// キーワード別の画像マッピング（フォールバック用）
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
 * AIを使って料理名から英語の検索キーワードを生成
 */
async function generateSearchKeyword(dishName: string, cuisineType?: string): Promise<string | null> {
  // キャッシュをチェック
  const cacheKey = `${dishName}_${cuisineType || ''}`;
  if (keywordCache[cacheKey]) {
    return keywordCache[cacheKey];
  }

  const apiKey = import.meta.env.VITE_API_KEY;
  if (!apiKey) {
    return null;
  }

  try {
    // 簡単な翻訳APIの代わりに、料理名を解析して英語キーワードを生成
    // 実際にはGemini APIを使うこともできますが、ここでは軽量な方法を使用
    
    // まず既存のマッピングを確認
    const dishNameMap: Record<string, string> = {
      '味噌汁': 'miso soup', 'みそ汁': 'miso soup',
      'から揚げ': 'fried chicken', '唐揚げ': 'fried chicken',
      '生姜焼き': 'ginger pork', 'しょうが焼き': 'ginger pork',
      '照り焼き': 'teriyaki', '照焼': 'teriyaki',
      'とんかつ': 'tonkatsu', 'トンカツ': 'tonkatsu',
      'ハンバーグ': 'hamburger steak',
      'チャーハン': 'fried rice',
      'ラーメン': 'ramen',
      'うどん': 'udon',
      'そば': 'soba',
      'パスタ': 'pasta',
      'スパゲッティ': 'spaghetti',
      'カレー': 'curry',
      'サラダ': 'salad',
      'サバの味噌煮': 'mackerel miso',
      '焼き鮭': 'grilled salmon',
      'エビフライ': 'fried shrimp',
      '天ぷら': 'tempura',
      '餃子': 'gyoza',
      '麻婆豆腐': 'mapo tofu',
      // 酢の物・和え物
      'きゅうりとワカメの酢の物': 'cucumber wakame salad',
      'きゅうりとわかめの酢の物': 'cucumber wakame salad',
      'きゅうりの酢の物': 'cucumber vinegar salad',
      '酢の物': 'vinegar salad',
      'わかめ': 'wakame seaweed',
      'ワカメ': 'wakame seaweed',
      'きゅうり': 'cucumber',
      // その他の和え物
      'ほうれん草のおひたし': 'boiled spinach',
      'ほうれん草の和え物': 'spinach salad',
      'ナムル': 'namul korean vegetables',
      'きんぴら': 'kinpira gobo',
    };

    // 完全一致をチェック
    if (dishNameMap[dishName]) {
      keywordCache[cacheKey] = dishNameMap[dishName];
      return dishNameMap[dishName];
    }

    // 部分一致をチェック
    for (const [jp, en] of Object.entries(dishNameMap)) {
      if (dishName.includes(jp)) {
        keywordCache[cacheKey] = en;
        return en;
      }
    }

    return null;
  } catch (error) {
    console.error('Error generating search keyword:', error);
    return null;
  }
}

/**
 * 料理の画像URLを取得（非同期版 - ローカル画像優先、Unsplash APIはフォールバック）
 * @param dishName 料理名
 * @param cuisineType 料理タイプ（和食/洋食/中華）
 * @param imageKey 画像キー（レシピのimageKeyフィールド）
 * @param imageKeyword AIが生成した画像検索キーワード
 */
export async function getRecipeImageUrlAsync(
  dishName: string, 
  cuisineType?: string,
  _width: number = 400, 
  _height: number = 300,
  imageKeyword?: string,
  imageKey?: string
): Promise<string> {
  // 1. ローカル画像を最優先でチェック
  if (import.meta.env.DEV) {
    console.log(`[getRecipeImageUrlAsync] dishName: "${dishName}", imageKey: "${imageKey}", imageKeyword: "${imageKeyword}"`);
  }
  
  const localImageUrl = getLocalImageUrl(dishName, imageKey);
  if (localImageUrl) {
    if (import.meta.env.DEV) {
      console.log(`✓ Using local image: "${localImageUrl}"`);
    }
    // 画像の存在確認は、実際の読み込み時にエラーハンドリングで処理する
    return localImageUrl;
  }
  
  // 2. ローカル画像がない場合、Unsplash APIを使用（フォールバック）
  // AIが生成したimageKeywordから検索
  if (imageKeyword && imageKeyword.trim()) {
    const unsplashImage = await searchUnsplashImage(imageKeyword.trim(), cuisineType);
    if (unsplashImage) {
      if (import.meta.env.DEV) {
        console.log(`✓ Image found using imageKeyword: "${imageKeyword}"`);
      }
      return unsplashImage;
    }
    
    // フォールバック: キーワードマッピングから検索
    const found = findBestImage(imageKeyword);
    if (found) return found;
  }
  
  // 3. imageKeywordがない場合、AIで検索キーワードを生成
  const generatedKeyword = await generateSearchKeyword(dishName, cuisineType);
  if (generatedKeyword) {
    const unsplashImage = await searchUnsplashImage(generatedKeyword, cuisineType);
    if (unsplashImage) {
      if (import.meta.env.DEV) {
        console.log(`✓ Image found using generated keyword: "${generatedKeyword}"`);
      }
      return unsplashImage;
    }
  }
  
  // 2. 料理名からUnsplash APIで検索（複数のパターンを試す）
  const searchQueries: string[] = [];
  
  // まず料理名全体を追加
  searchQueries.push(dishName);
  
  // 料理名に「の」が含まれている場合、主要部分を抽出
  if (dishName.includes('の')) {
    const parts = dishName.split('の');
    if (parts.length > 0 && parts[0].trim()) {
      searchQueries.push(parts[0].trim());
      // 「の」の後の部分も追加（例：「鶏のから揚げ」→「から揚げ」）
      if (parts.length > 1 && parts[1].trim()) {
        searchQueries.push(parts[1].trim());
      }
    }
  }
  
  // 料理名に「と」が含まれている場合、各部分を抽出
  if (dishName.includes('と')) {
    const parts = dishName.split('と');
    parts.forEach(part => {
      if (part.trim()) {
        searchQueries.push(part.trim());
      }
    });
  }
  
  // 料理名に「・」が含まれている場合、各部分を抽出
  if (dishName.includes('・')) {
    const parts = dishName.split('・');
    parts.forEach(part => {
      if (part.trim()) {
        searchQueries.push(part.trim());
      }
    });
  }
  
  // 重複を削除
  const uniqueQueries = Array.from(new Set(searchQueries));
  
  // 各検索クエリを試す（料理タイプも渡す）
  for (const query of uniqueQueries) {
    if (!query || query.trim() === '') continue;
    
    const unsplashImage = await searchUnsplashImage(query.trim(), cuisineType);
    if (unsplashImage) {
      if (import.meta.env.DEV) {
        console.log(`✓ Image found using dish name: "${query}"`);
      }
      return unsplashImage;
    }
  }
  
  // フォールバック: 料理名からキーワードマッピングで検索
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
 * 料理の画像URLを取得（同期版 - 既存の実装を維持）
 * @param dishName 料理名（フォールバック用）
 * @param cuisineType 料理タイプ（和食/洋食/中華）
 * @param _width 幅（未使用）
 * @param _height 高さ（未使用）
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
