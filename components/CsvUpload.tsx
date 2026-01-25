import React, { useState } from 'react';
import { Recipe } from '../types';
import { Upload, FileText, X, CheckCircle, AlertCircle } from 'lucide-react';
import { loadCsvFile } from '../services/csvService';

interface CsvUploadProps {
  onRecipesLoaded: (recipes: Recipe[]) => void;
  existingRecipes?: Recipe[];
  isSeniorMode?: boolean;
}

const CsvUpload: React.FC<CsvUploadProps> = ({ onRecipesLoaded, existingRecipes = [], isSeniorMode = false }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loadedRecipes, setLoadedRecipes] = useState<Recipe[]>([]);

  const handleFile = async (file: File) => {
    if (!file.name.endsWith('.csv')) {
      setError('CSVファイルを選択してください');
      return;
    }

    setIsLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const recipes = await loadCsvFile(file);
      
      if (recipes.length === 0) {
        setError('CSVファイルに有効なレシピデータが見つかりませんでした');
        setIsLoading(false);
        return;
      }

      setLoadedRecipes(recipes);
      onRecipesLoaded(recipes);
      setSuccess(`${recipes.length}件のレシピを読み込みました`);
    } catch (err) {
      console.error('CSV読み込みエラー:', err);
      setError(err instanceof Error ? err.message : 'CSVファイルの読み込みに失敗しました');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);

    const file = e.dataTransfer.files[0];
    if (file) {
      handleFile(file);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFile(file);
    }
  };

  const handleClear = () => {
    setLoadedRecipes([]);
    setSuccess(null);
    setError(null);
    onRecipesLoaded([]);
  };

  return (
    <div className="w-full">
      <h3 className={`font-bold mb-4 flex items-center gap-2 ${isSeniorMode ? 'text-xl' : 'text-lg'}`}>
        <FileText className="text-orange-500" /> レシピCSVファイル
      </h3>
      
      <div className="mb-4">
        <p className="text-sm text-stone-600 mb-2">
          CSVファイルをアップロードすると、そのレシピからAIが献立を選びます。
        </p>
        <p className="text-xs text-stone-500 mb-2">
          CSV形式: 名前, 説明, 調理時間, 費用, 材料名（カンマ区切り）, 材料量（カンマ区切り）, 手順（カンマ区切り）, タグ（カンマ区切り）, ジャンル, 画像キー, 画像キーワード
        </p>
        <a 
          href="/sample-recipes.csv" 
          download
          className="text-xs text-orange-600 hover:text-orange-800 underline"
        >
          サンプルCSVファイルをダウンロード
        </a>
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3">
          <AlertCircle className="text-red-500 flex-shrink-0 mt-0.5" size={20} />
          <div className="flex-1">
            <p className="text-red-800 font-medium">{error}</p>
          </div>
        </div>
      )}

      {success && (
        <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-xl flex items-start gap-3">
          <CheckCircle className="text-green-500 flex-shrink-0 mt-0.5" size={20} />
          <div className="flex-1">
            <p className="text-green-800 font-medium">{success}</p>
            {loadedRecipes.length > 0 && (
              <div className="mt-2">
                <p className="text-sm text-green-700 mb-2">読み込まれたレシピ:</p>
                <div className="flex flex-wrap gap-2">
                  {loadedRecipes.slice(0, 10).map((recipe) => (
                    <span key={recipe.id} className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-md">
                      {recipe.name}
                    </span>
                  ))}
                  {loadedRecipes.length > 10 && (
                    <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-md">
                      +{loadedRecipes.length - 10}件
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
          <button
            onClick={handleClear}
            className="text-green-600 hover:text-green-800 flex-shrink-0"
          >
            <X size={18} />
          </button>
        </div>
      )}

      <div
        onDrop={handleDrop}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        className={`
          border-2 border-dashed rounded-xl p-8 text-center transition-all cursor-pointer
          ${isDragging 
            ? 'border-orange-500 bg-orange-50' 
            : 'border-stone-300 bg-stone-50 hover:border-orange-400 hover:bg-orange-50/50'
          }
          ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}
        `}
        onClick={() => !isLoading && document.getElementById('csv-file-input')?.click()}
      >
        <input
          id="csv-file-input"
          type="file"
          accept=".csv"
          onChange={handleFileInput}
          className="hidden"
          disabled={isLoading}
        />
        
        {isLoading ? (
          <div className="flex flex-col items-center gap-3">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
            <p className="text-stone-600">読み込み中...</p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3">
            <Upload className="text-orange-500" size={48} />
            <div>
              <p className={`font-bold text-stone-800 mb-1 ${isSeniorMode ? 'text-lg' : 'text-base'}`}>
                CSVファイルをドラッグ&ドロップ
              </p>
              <p className="text-stone-500 text-sm">またはクリックしてファイルを選択</p>
            </div>
          </div>
        )}
      </div>

      {existingRecipes.length > 0 && (
        <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-xl">
          <p className="text-sm text-blue-800">
            現在 {existingRecipes.length} 件のレシピが登録されています。
            {loadedRecipes.length > 0 && ' 新しいレシピが追加されました。'}
          </p>
        </div>
      )}
    </div>
  );
};

export default CsvUpload;

