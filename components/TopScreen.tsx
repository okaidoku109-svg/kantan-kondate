import React from 'react';
import { ChefHat, ArrowRight } from 'lucide-react';

interface TopScreenProps {
  onStart: () => void;
}

const TopScreen: React.FC<TopScreenProps> = ({ onStart }) => {
  return (
    <div className="min-h-screen bg-orange-50 flex flex-col items-center justify-center p-6 text-stone-800 relative overflow-hidden">
      {/* Background Decorations */}
      <div className="absolute top-[-10%] left-[-10%] w-64 h-64 bg-orange-200 rounded-full opacity-30 blur-3xl"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-80 h-80 bg-yellow-200 rounded-full opacity-30 blur-3xl"></div>

      <div className="max-w-md w-full flex flex-col items-center z-10 animate-fade-in">
        
        {/* Title Section - Adjusted for no image */}
        <div className="text-center mb-16 mt-8">
          <div className="flex flex-col items-center justify-center gap-3 mb-6 text-orange-600">
            <div className="bg-white p-4 rounded-full shadow-md">
                <ChefHat size={64} />
            </div>
            <span className="font-bold tracking-widest uppercase text-sm mt-2">Kantan Kondate</span>
          </div>
          <h1 className="text-5xl font-bold mb-6 text-stone-800 leading-tight">
            かんたん<br />
            <span className="text-orange-500">献立365</span>
          </h1>
          <p className="text-stone-500 text-xl leading-relaxed">
            忙しい毎日の食事作りを、<br />もっと楽しく。
          </p>
        </div>

        {/* One Soup Two Sides Meals Image */}
        <div className="mb-8 w-full max-w-sm">
          <img 
            src="/images/one%20soup%20two%20sides%20meals.png" 
            alt="一汁二菜の献立"
            className="w-full h-auto rounded-2xl shadow-lg"
            onError={(e) => {
              // エラー時は元のパスを試す
              const target = e.target as HTMLImageElement;
              if (target.src.includes('%20')) {
                target.src = '/images/one soup two sides meals.png';
              }
            }}
          />
        </div>

        {/* Start Button */}
        <button
          onClick={onStart}
          className="w-full bg-orange-500 text-white text-xl font-bold py-4 rounded-full shadow-lg hover:bg-orange-600 hover:shadow-xl transition-all transform hover:scale-105 flex items-center justify-center gap-3 group"
        >
          はじめる
          <ArrowRight className="group-hover:translate-x-1 transition-transform" />
        </button>

        <p className="mt-8 text-xs text-stone-400">
          登録不要・すぐにご利用いただけます
        </p>
      </div>
    </div>
  );
};

export default TopScreen;