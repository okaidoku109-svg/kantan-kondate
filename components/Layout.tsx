import React from 'react';
import { Home, ShoppingCart, Heart, User } from 'lucide-react';
import { ViewState } from '../types';

interface LayoutProps {
  children: React.ReactNode;
  currentView: ViewState;
  onChangeView: (view: ViewState) => void;
  isSeniorMode: boolean;
}

const Layout: React.FC<LayoutProps> = ({ children, currentView, onChangeView, isSeniorMode }) => {
  const textSize = isSeniorMode ? 'text-lg' : 'text-base';

  return (
    <div className={`min-h-screen flex flex-col bg-stone-50 text-stone-800 ${textSize}`}>
      {/* Header */}
      <header className="bg-orange-500 text-white p-4 sticky top-0 z-10 shadow-md">
        <div className="max-w-4xl mx-auto flex justify-between items-center">
          <h1 className={`font-bold ${isSeniorMode ? 'text-3xl' : 'text-2xl'}`}>
            かんたん献立365
          </h1>
          <div className="text-orange-100 text-sm">
            {isSeniorMode ? '見やすいモード' : '通常モード'}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow p-4 pb-24 max-w-4xl mx-auto w-full">
        {children}
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-stone-200 pb-safe">
        <div className="flex justify-around max-w-4xl mx-auto">
          <button 
            onClick={() => onChangeView(ViewState.DASHBOARD)}
            className={`flex flex-col items-center p-3 w-full ${currentView === ViewState.DASHBOARD ? 'text-orange-600' : 'text-stone-400'}`}
          >
            <Home size={28} strokeWidth={currentView === ViewState.DASHBOARD ? 2.5 : 2} />
            <span className="text-xs font-medium mt-1">ホーム</span>
          </button>
          
          <button 
            onClick={() => onChangeView(ViewState.SHOPPING)}
            className={`flex flex-col items-center p-3 w-full ${currentView === ViewState.SHOPPING ? 'text-orange-600' : 'text-stone-400'}`}
          >
            <ShoppingCart size={28} strokeWidth={currentView === ViewState.SHOPPING ? 2.5 : 2} />
            <span className="text-xs font-medium mt-1">買い物</span>
          </button>

          <button 
            onClick={() => onChangeView(ViewState.FAVORITES)}
            className={`flex flex-col items-center p-3 w-full ${currentView === ViewState.FAVORITES ? 'text-orange-600' : 'text-stone-400'}`}
          >
            <Heart size={28} strokeWidth={currentView === ViewState.FAVORITES ? 2.5 : 2} />
            <span className="text-xs font-medium mt-1">保存</span>
          </button>

          <button 
            onClick={() => onChangeView(ViewState.PROFILE)}
            className={`flex flex-col items-center p-3 w-full ${currentView === ViewState.PROFILE ? 'text-orange-600' : 'text-stone-400'}`}
          >
            <User size={28} strokeWidth={currentView === ViewState.PROFILE ? 2.5 : 2} />
            <span className="text-xs font-medium mt-1">マイプロフィール</span>
          </button>
        </div>
      </nav>
    </div>
  );
};

export default Layout;