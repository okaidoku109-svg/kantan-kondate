import React, { useState } from 'react';
import { UserProfile } from '../types';
import { User, Wallet, CheckCircle, Users, ThumbsDown, ArrowLeft } from 'lucide-react';

interface OnboardingProps {
  onComplete: (profile: UserProfile) => void;
  initialProfile?: UserProfile;
}

const BUDGET_OPTIONS = [1000, 2000, 3000, 4000, 5000, 6000, 7000, 8000, 9000, 10000];

const Onboarding: React.FC<OnboardingProps> = ({ onComplete, initialProfile }) => {
  const [step, setStep] = useState(1);
  const [profile, setProfile] = useState<UserProfile>({
    familySize: 2,
    userGender: 'female',
    userAgeGroup: '30s',
    childAgeGroup: 'elementary',
    childGender: 'girl',
    allergies: '',
    dislikes: '',
    budgetPerWeek: 5000,
    isSeniorMode: false,
    ...(initialProfile || {})
  });

  const handleNext = () => {
    if (step < 4) setStep(step + 1);
    else onComplete(profile);
  };

  return (
    <div className={`flex flex-col items-center justify-center text-stone-800 ${!initialProfile ? 'min-h-screen bg-orange-50 p-6' : 'w-full py-4'}`}>
      <div className={`bg-white rounded-2xl shadow-xl p-8 w-full max-w-md ${!initialProfile ? '' : 'shadow-sm border border-stone-100'}`}>
        <h2 className="text-2xl font-bold text-center mb-8 text-orange-600">
          {initialProfile ? '設定の変更' : (
            <>
              {step === 1 && "家族構成を教えてください"}
              {step === 2 && "食費の目安は？"}
              {step === 3 && "アレルギーや苦手なものは？"}
              {step === 4 && "表示設定"}
            </>
          )}
        </h2>

        <div className="min-h-[200px]">
          {(step === 1 || initialProfile) && (
            <div className="space-y-6 mb-8">
               {initialProfile && <h3 className="font-bold text-lg border-b pb-2 mb-4 text-stone-500">基本情報</h3>}
              {/* 利用者（親・シニア）の設定 */}
              <div>
                <label className="block text-lg font-medium mb-2 flex items-center gap-2">
                  <User className="text-orange-500" /> あなたについて
                </label>
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <span className="text-sm text-stone-500 block mb-1">性別</span>
                    <select
                      className="w-full p-3 text-lg border-2 border-stone-200 rounded-xl focus:border-orange-500 outline-none bg-stone-50"
                      value={profile.userGender}
                      onChange={(e) => setProfile({ ...profile, userGender: e.target.value })}
                    >
                      <option value="female">女性</option>
                      <option value="male">男性</option>
                      <option value="other">その他</option>
                    </select>
                  </div>
                  <div>
                    <span className="text-sm text-stone-500 block mb-1">年代</span>
                    <select
                      className="w-full p-3 text-lg border-2 border-stone-200 rounded-xl focus:border-orange-500 outline-none bg-stone-50"
                      value={profile.userAgeGroup}
                      onChange={(e) => setProfile({ ...profile, userAgeGroup: e.target.value })}
                    >
                      <option value="20s">20代</option>
                      <option value="30s">30代</option>
                      <option value="40s">40代</option>
                      <option value="50s">50代</option>
                      <option value="60s">60代</option>
                      <option value="70s">70代以上</option>
                    </select>
                  </div>
                </div>
                <div>
                  <span className="text-sm text-stone-500 block mb-1">家族の人数</span>
                  <select
                    className="w-full p-3 text-lg border-2 border-stone-200 rounded-xl focus:border-orange-500 outline-none bg-stone-50"
                    value={profile.familySize}
                    onChange={(e) => setProfile({ ...profile, familySize: parseInt(e.target.value) })}
                  >
                    {[1, 2, 3, 4, 5, 6].map(num => (
                      <option key={num} value={num}>{num}人</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* 子供の設定 */}
              <div>
                <label className="block text-lg font-medium mb-2 flex items-center gap-2">
                  <Users className="text-orange-500" /> ご家族（お子様）
                </label>
                <div className="space-y-3">
                  <div>
                    <span className="text-sm text-stone-500 block mb-1">年齢層</span>
                    <select
                      className="w-full p-3 text-lg border-2 border-stone-200 rounded-xl focus:border-orange-500 outline-none bg-stone-50"
                      value={profile.childAgeGroup}
                      onChange={(e) => {
                        const newVal = e.target.value;
                        // Default gender adjustment when switching types
                        let newGender = profile.childGender;
                        if (newVal !== 'none' && (newGender === 'none')) {
                           newGender = 'girl';
                        }
                        setProfile({ ...profile, childAgeGroup: newVal, childGender: newGender });
                      }}
                    >
                      <option value="none">いない</option>
                      <option value="infant">幼児 (1-5歳)</option>
                      <option value="elementary">小学生 (6-12歳)</option>
                      <option value="teen">中高生 (13-18歳)</option>
                    </select>
                  </div>

                  {profile.childAgeGroup !== 'none' && (
                    <div className="animate-fade-in">
                      <span className="text-sm text-stone-500 block mb-1">性別</span>
                      <select
                        className="w-full p-3 text-lg border-2 border-stone-200 rounded-xl focus:border-orange-500 outline-none bg-stone-50"
                        value={profile.childGender}
                        onChange={(e) => setProfile({ ...profile, childGender: e.target.value })}
                      >
                        <option value="girl">女の子</option>
                        <option value="boy">男の子</option>
                        <option value="other">その他</option>
                      </select>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {(step === 2 || initialProfile) && (
            <div className="mb-8">
              {initialProfile && <h3 className="font-bold text-lg border-b pb-2 mb-4 text-stone-500">予算</h3>}
              <label className="block text-lg font-medium mb-4 flex items-center gap-2">
                <Wallet className="text-orange-500" /> 1週間の予算目安
              </label>
              <div className="grid grid-cols-2 gap-3">
                {BUDGET_OPTIONS.map((amount) => (
                    <label 
                        key={amount}
                        className={`
                            flex items-center justify-center p-4 rounded-xl border-2 cursor-pointer transition-all
                            ${profile.budgetPerWeek === amount 
                                ? 'border-orange-500 bg-orange-50 text-orange-700 font-bold shadow-sm' 
                                : 'border-stone-200 bg-white text-stone-600 hover:border-orange-300 hover:bg-stone-50'}
                        `}
                    >
                        <input 
                            type="radio" 
                            name="budget" 
                            value={amount}
                            checked={profile.budgetPerWeek === amount}
                            onChange={() => setProfile({ ...profile, budgetPerWeek: amount })}
                            className="hidden"
                        />
                        {amount.toLocaleString()} 円
                    </label>
                ))}
              </div>
              <p className="text-stone-500 text-center mt-4 text-sm">
                ※あくまで目安として献立を作成します
              </p>
            </div>
          )}

          {(step === 3 || initialProfile) && (
            <div className="mb-8">
              {initialProfile && <h3 className="font-bold text-lg border-b pb-2 mb-4 text-stone-500">食事の好み</h3>}
              
              <div className="mb-6">
                <label className="block text-lg font-medium mb-2 flex items-center gap-2">
                  <CheckCircle className="text-orange-500" /> アレルギー食材
                </label>
                <textarea
                  className="w-full p-4 text-lg border-2 border-stone-200 rounded-xl focus:border-orange-500 outline-none bg-stone-50 h-24 resize-none"
                  placeholder="例：そば、エビ、ピーナッツ"
                  value={profile.allergies}
                  onChange={(e) => setProfile({ ...profile, allergies: e.target.value })}
                />
                <p className="text-stone-500 mt-2 text-sm">
                  これらは絶対に使用しません。
                </p>
              </div>

              <div>
                <label className="block text-lg font-medium mb-2 flex items-center gap-2">
                  <ThumbsDown className="text-orange-500" /> 苦手な食材・好き嫌い
                </label>
                <textarea
                  className="w-full p-4 text-lg border-2 border-stone-200 rounded-xl focus:border-orange-500 outline-none bg-stone-50 h-24 resize-none"
                  placeholder="例：ピーマン、パクチー、辛いもの"
                  value={profile.dislikes}
                  onChange={(e) => setProfile({ ...profile, dislikes: e.target.value })}
                />
                <p className="text-stone-500 mt-2 text-sm">
                  これらはなるべく避けるように提案します。
                </p>
              </div>
            </div>
          )}
          
          {(step === 4 || initialProfile) && (
            <div className="space-y-6 mb-8">
               {initialProfile && <h3 className="font-bold text-lg border-b pb-2 mb-4 text-stone-500">表示設定</h3>}
               <label className="flex items-center space-x-4 p-4 border-2 rounded-xl border-stone-200 has-[:checked]:border-orange-500 has-[:checked]:bg-orange-50 cursor-pointer">
                <input 
                  type="checkbox" 
                  className="w-6 h-6 accent-orange-500"
                  checked={profile.isSeniorMode}
                  onChange={(e) => setProfile({...profile, isSeniorMode: e.target.checked})}
                />
                <div>
                  <div className="text-lg font-bold">シニア向けモード</div>
                  <div className="text-sm text-stone-600">文字を大きく、和食中心の優しい献立を優先します。</div>
                </div>
               </label>
            </div>
          )}
        </div>

        <div className="mt-8 flex justify-between">
          {step > 1 && !initialProfile ? (
             <button
              onClick={() => setStep(step - 1)}
              className="p-3 rounded-full text-stone-500 hover:bg-stone-100"
            >
              <ArrowLeft size={24} />
            </button>
          ) : <div></div>}
          
          <button
            onClick={handleNext}
            className="bg-orange-500 text-white px-8 py-3 rounded-full font-bold shadow-lg hover:bg-orange-600 transition-all transform hover:scale-105 w-full md:w-auto ml-auto"
          >
            {step === 4 || initialProfile ? "設定を保存する" : "次へ"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Onboarding;