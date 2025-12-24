
import React, { useState, useRef } from 'react';
import { useSettings } from '../contexts/SettingsContext';
import { useAccessibility } from '../contexts/AccessibilityContext';
import ColorPicker from './ColorPicker';
import { LockClosedIcon, PhotoIcon, VideoCameraIcon, SparklesIcon } from './icons';

interface SettingsModalProps {
  onClose: () => void;
}

type Tab = 'main' | 'telegram' | 'color' | 'background';

const SettingsModal: React.FC<SettingsModalProps> = ({ onClose }) => {
  const { settings, setSettings, isSettingsLocked, setIsSettingsLocked } = useSettings();
  const { speak } = useAccessibility();

  // Lock Screen State
  const [inputCode, setInputCode] = useState('');
  const [unlockError, setUnlockError] = useState('');
  // Local UI state to handle the transition from Locked -> Unlocked within this session
  const [isUnlockedSession, setIsUnlockedSession] = useState(!isSettingsLocked);

  // Settings Form State
  const [localSettings, setLocalSettings] = useState(settings);
  const [activeTab, setActiveTab] = useState<Tab>('main');
  const [mediaError, setMediaError] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const bgFileInputRef = useRef<HTMLInputElement>(null);

  // --- Handlers ---

  const handleUnlock = (e: React.FormEvent) => {
      e.preventDefault();
      if (inputCode === '90/90') {
          setIsUnlockedSession(true);
          setIsSettingsLocked(false); // Unlock logic
          speak('تم فتح الإعدادات');
      } else {
          setUnlockError('الرمز غير صحيح');
          speak('الرمز غير صحيح');
      }
  };

  const handleSave = () => {
      setSettings(localSettings);
      // Lock the settings upon saving
      setIsSettingsLocked(true); 
      speak('تم حفظ الإعدادات وتأمينها');
      onClose();
  };
  
  const handleClose = () => {
    speak('تم إغلاق الإعدادات');
    onClose();
  }

  const handleThemeChange = (theme: 'light' | 'dark') => {
    setLocalSettings(prev => ({ ...prev, theme }));
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (loadEvent) => {
        const result = loadEvent.target?.result;
        if (typeof result === 'string') {
          setLocalSettings(prev => ({...prev, logoUrl: result}));
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveLogo = (e: React.MouseEvent) => {
    e.stopPropagation();
    setLocalSettings(prev => ({...prev, logoUrl: ''}));
    if(fileInputRef.current) {
        fileInputRef.current.value = "";
    }
  };
  
  const handleBackgroundMediaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      setMediaError('');
      const file = e.target.files?.[0];
      if (!file) return;

      // 3MB limit for localStorage safety
      if (file.size > 3 * 1024 * 1024) {
          setMediaError('حجم الملف كبير جداً. يرجى اختيار ملف أقل من 3 ميجابايت.');
          speak('حجم الملف كبير جداً');
          return;
      }

      const isImage = file.type.startsWith('image/');
      const isVideo = file.type.startsWith('video/');

      if (localSettings.backgroundType === 'image' && !isImage) {
          setMediaError('يرجى اختيار ملف صورة.');
          return;
      }
      if (localSettings.backgroundType === 'video' && !isVideo) {
          setMediaError('يرجى اختيار ملف فيديو.');
          return;
      }

      const reader = new FileReader();
      reader.onload = (loadEvent) => {
          const result = loadEvent.target?.result;
          if (typeof result === 'string') {
              setLocalSettings(prev => ({ ...prev, backgroundMediaUrl: result }));
          }
      };
      reader.onerror = () => {
          setMediaError('حدث خطأ أثناء قراءة الملف.');
      }
      reader.readAsDataURL(file);
  };

  const handleInsertPlaceholder = (placeholder: string) => {
    const textarea = document.getElementById('telegramMessageFormat') as HTMLTextAreaElement | null;
    if (textarea) {
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const text = textarea.value;
      const newText = text.substring(0, start) + placeholder + text.substring(end);
      setLocalSettings(prev => ({ ...prev, telegramMessageFormat: newText }));
      
      setTimeout(() => {
        textarea.focus();
        textarea.selectionStart = textarea.selectionEnd = start + placeholder.length;
      }, 0);
    }
  };

  const handleResetTemplate = () => {
    const defaultFormat = `*طلب جديد* #{orderId} 🔔

*اسم الزبون:* {customerName}
*يوزر الزبون:* {customerUsername}
*رقم الزبون:* {customerPhone}
*اسم المنتج:* {product}
*سعر المنتج:* {price} د.ع
*المحافظة:* {province}
*المنطقة:* {region}
*سعر التوصيل:* {deliveryFee} د.ع
*منصة البيع:* {salesPlatform}
*مدة المنتج:* {productDuration}
*ضمان المنتج:* {productWarranty}
*طريقة الدفع:* {paymentMethod}
{expirationDate}
*التاريخ:* {date}`;
    setLocalSettings(prev => ({ ...prev, telegramMessageFormat: defaultFormat }));
  };


  const inputClasses = "w-full px-3 py-2.5 rounded-lg focus:ring-2 focus:ring-primary-400/80 focus:border-primary-400/0 text-gray-900 dark:text-white transition-all duration-200 placeholder:text-gray-400 dark:placeholder:text-gray-500 outline-none bg-white/20 dark:bg-black/20 border border-white/30 dark:border-white/10 shadow-inner-sm";
  const glassButtonClasses = "px-5 py-2.5 rounded-xl transition-colors font-semibold bg-white/20 dark:bg-black/20 hover:bg-white/30 dark:hover:bg-black/30 text-gray-800 dark:text-gray-200";
  const primaryButtonClasses = "px-5 py-2.5 bg-primary-600 text-white rounded-xl hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 dark:focus:ring-offset-gray-900/50 transition-colors font-semibold shadow-lg shadow-primary-500/30";
  const tabButtonBase = "flex-1 py-2 px-2 rounded-lg transition-all text-sm font-semibold duration-300 whitespace-nowrap";
  const activeTabStyle = "bg-white/60 dark:bg-black/40 shadow-md text-primary-600 dark:text-primary-300";
  const inactiveTabStyle = "text-gray-700 dark:text-gray-300 hover:bg-white/20 dark:hover:bg-black/20";

  const placeholders = ['{orderId}', '{customerName}', '{customerUsername}', '{customerPhone}', '{product}', '{price}', '{province}', '{region}', '{deliveryFee}', '{salesPlatform}', '{productDuration}', '{productWarranty}', '{paymentMethod}', '{expirationDate}', '{date}'];

  const renderTabContent = () => {
    switch(activeTab) {
      case 'main':
        return (
          <div className="space-y-6 animate-scale-in">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">الثيم</label>
              <div className="flex gap-2 p-1 rounded-xl bg-black/5 dark:bg-white/5">
                <button onClick={() => handleThemeChange('light')} className={`flex-1 p-2 rounded-lg transition-colors text-sm font-semibold flex items-center justify-center gap-2 ${localSettings.theme === 'light' ? activeTabStyle : inactiveTabStyle}`}>
                  <span className="text-lg">☀️</span> فاتح
                </button>
                <button onClick={() => handleThemeChange('dark')} className={`flex-1 p-2 rounded-lg transition-colors text-sm font-semibold flex items-center justify-center gap-2 ${localSettings.theme === 'dark' ? activeTabStyle : inactiveTabStyle}`}>
                  <span className="text-lg">🌙</span> داكن
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="storeName" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">اسم المتجر</label>
              <input 
                  type="text" 
                  id="storeName"
                  value={localSettings.storeName}
                  onChange={e => setLocalSettings(prev => ({ ...prev, storeName: e.target.value }))}
                  className={inputClasses}
                  placeholder="ادخل اسم متجرك"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">الشعار (اختياري)</label>
              <div 
                  className="mt-1 flex justify-center items-center px-6 py-5 border-2 border-white/20 dark:border-white/10 border-dashed rounded-lg cursor-pointer hover:border-primary-400/80 dark:hover:border-primary-500/80 transition-colors duration-200 bg-transparent"
                  onClick={() => fileInputRef.current?.click()}
              >
                  <input ref={fileInputRef} id="logo-upload" name="logo-upload" type="file" className="sr-only" accept="image/*" onChange={handleLogoChange} />
                  {localSettings.logoUrl ? (
                      <div className="relative group">
                          <img src={localSettings.logoUrl} alt="معاينة الشعار" className="max-h-24 max-w-xs object-contain rounded-md" />
                          <div className="absolute inset-0 bg-black/70 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded-md">
                              <button
                                  type="button"
                                  onClick={handleRemoveLogo}
                                  className="p-2 bg-red-500 text-white rounded-full hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 focus:ring-offset-black/50"
                                  aria-label="Remove logo"
                              >
                                  <span className="text-xl">🗑️</span>
                              </button>
                          </div>
                      </div>
                  ) : (
                      <div className="space-y-1 text-center">
                          <span className="mx-auto text-4xl text-gray-400 dark:text-gray-500">📷</span>
                          <div className="flex text-sm text-gray-600 dark:text-gray-400">
                              <p className="font-semibold text-primary-600 dark:text-primary-400">ارفع ملفاً</p>
                              <p className="pr-1">أو اسحبه وأفلته</p>
                          </div>
                          <p className="text-xs text-gray-500 dark:text-gray-500">PNG, JPG, SVG</p>
                      </div>
                  )}
              </div>
            </div>
          </div>
        );
      case 'telegram':
        return (
          <div className="animate-scale-in">
            <h3 className="text-lg font-semibold mb-3 text-gray-800 dark:text-white">ربط بوت تليجرام</h3>
            <div className="space-y-4">
              <div className="p-3 rounded-lg bg-yellow-500/10 text-yellow-800 dark:text-yellow-200 text-sm border border-yellow-500/20 flex items-start gap-2">
                <span className="text-lg mt-0.5">⚠️</span>
                <div>
                  <strong className="font-semibold">تحذير أمني:</strong>
                  <p>تخزين توكن البوت في المتصفح يعرضه لمخاطر أمنية. تعامل معه ككلمة مرور ولا تشاركه أبداً.</p>
                </div>
              </div>
              <div>
                <label htmlFor="telegramToken" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">توكن البوت</label>
                <input type="password" id="telegramToken" placeholder="أدخل توكن البوت هنا" value={localSettings.telegramToken} onChange={e => setLocalSettings(prev => ({...prev, telegramToken: e.target.value}))} className={inputClasses}/>
              </div>
              <div>
                <label htmlFor="telegramChatId" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">معرّف المحادثة (Chat ID)</label>
                <input type="text" id="telegramChatId" placeholder="أدخل معرّف المحادثة هنا" value={localSettings.telegramChatId} onChange={e => setLocalSettings(prev => ({...prev, telegramChatId: e.target.value}))} className={inputClasses}/>
              </div>
              <div>
                <label htmlFor="telegramMessageFormat" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">قالب رسالة التليجرام</label>
                <textarea 
                  id="telegramMessageFormat" 
                  rows={8}
                  className={`${inputClasses} font-mono text-sm leading-6`}
                  value={localSettings.telegramMessageFormat}
                  onChange={e => setLocalSettings(prev => ({ ...prev, telegramMessageFormat: e.target.value }))}
                  placeholder="خصص رسالتك هنا..."
                />
                <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                  <p className="font-semibold mb-1">المتغيرات المتاحة (انقر للإضافة):</p>
                  <div className="flex flex-wrap gap-1.5" style={{direction: 'ltr'}}>
                      {placeholders.map(p => (
                          <button key={p} type="button" onClick={() => handleInsertPlaceholder(p)} className="px-2 py-0.5 rounded font-mono text-gray-700 dark:text-gray-200 transition-colors bg-white/20 dark:bg-black/20 hover:bg-white/30 dark:hover:bg-black/30">
                              {p}
                          </button>
                      ))}
                  </div>
                </div>
                <button type="button" onClick={handleResetTemplate} className="text-sm mt-3 text-primary-600 dark:text-primary-400 hover:underline">
                  إعادة التعيين إلى الافتراضي
                </button>
              </div>
            </div>
          </div>
        );
      case 'color':
        return (
          <div className="animate-scale-in">
            <h3 className="text-lg font-semibold mb-3 text-gray-800 dark:text-white">اللون الأساسي</h3>
            <ColorPicker color={localSettings.primaryColor} onChange={(color) => setLocalSettings(prev => ({ ...prev, primaryColor: color }))} />
             <div className="flex items-center gap-2 mt-4 p-2 rounded-lg bg-white/20 dark:bg-black/20">
                 <div className="w-8 h-8 rounded-md border border-gray-300/50 dark:border-gray-600/50" style={{backgroundColor: localSettings.primaryColor}}></div>
                 <span className="font-mono font-semibold text-gray-700 dark:text-gray-300">{localSettings.primaryColor.toUpperCase()}</span>
             </div>
          </div>
        );
      case 'background':
          return (
              <div className="animate-scale-in space-y-6">
                  <h3 className="text-lg font-semibold mb-3 text-gray-800 dark:text-white">خلفية الموقع</h3>
                  
                  <div className="grid grid-cols-3 gap-3">
                      <button 
                        onClick={() => setLocalSettings(prev => ({ ...prev, backgroundType: 'gradient' }))}
                        className={`p-3 rounded-xl border-2 transition-all flex flex-col items-center gap-2 ${localSettings.backgroundType === 'gradient' ? 'border-primary-500 bg-primary-500/10' : 'border-transparent bg-white/10 dark:bg-black/20 hover:bg-white/20'}`}
                      >
                          <SparklesIcon className="w-8 h-8 text-primary-500" />
                          <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">تدرج لوني</span>
                      </button>
                      <button 
                        onClick={() => setLocalSettings(prev => ({ ...prev, backgroundType: 'image' }))}
                        className={`p-3 rounded-xl border-2 transition-all flex flex-col items-center gap-2 ${localSettings.backgroundType === 'image' ? 'border-primary-500 bg-primary-500/10' : 'border-transparent bg-white/10 dark:bg-black/20 hover:bg-white/20'}`}
                      >
                          <PhotoIcon className="w-8 h-8 text-purple-500" />
                          <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">صورة</span>
                      </button>
                       <button 
                        onClick={() => setLocalSettings(prev => ({ ...prev, backgroundType: 'video' }))}
                        className={`p-3 rounded-xl border-2 transition-all flex flex-col items-center gap-2 ${localSettings.backgroundType === 'video' ? 'border-primary-500 bg-primary-500/10' : 'border-transparent bg-white/10 dark:bg-black/20 hover:bg-white/20'}`}
                      >
                          <VideoCameraIcon className="w-8 h-8 text-rose-500" />
                          <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">فيديو</span>
                      </button>
                  </div>

                  {localSettings.backgroundType === 'gradient' && (
                      <div className="p-4 rounded-xl bg-white/10 dark:bg-black/10 text-center text-gray-600 dark:text-gray-400 text-sm">
                          سيتم استخدام التدرج اللوني المعتمد على اللون الأساسي.
                      </div>
                  )}

                  {(localSettings.backgroundType === 'image' || localSettings.backgroundType === 'video') && (
                      <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                              {localSettings.backgroundType === 'image' ? 'رفع صورة الخلفية' : 'رفع فيديو الخلفية'}
                          </label>
                           <div 
                                className="mt-1 flex justify-center items-center px-6 py-8 border-2 border-white/20 dark:border-white/10 border-dashed rounded-lg cursor-pointer hover:border-primary-400/80 dark:hover:border-primary-500/80 transition-colors duration-200 bg-white/5 dark:bg-black/5"
                                onClick={() => bgFileInputRef.current?.click()}
                            >
                                <input 
                                    ref={bgFileInputRef} 
                                    type="file" 
                                    className="sr-only" 
                                    accept={localSettings.backgroundType === 'image' ? "image/*" : "video/*"} 
                                    onChange={handleBackgroundMediaChange} 
                                />
                                {localSettings.backgroundMediaUrl ? (
                                    <div className="relative w-full h-40 rounded-lg overflow-hidden group">
                                        {localSettings.backgroundType === 'image' ? (
                                            <img src={localSettings.backgroundMediaUrl} alt="Background Preview" className="w-full h-full object-cover" />
                                        ) : (
                                            <video src={localSettings.backgroundMediaUrl} className="w-full h-full object-cover" autoPlay loop muted />
                                        )}
                                         <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                            <span className="text-white font-semibold">تغيير الملف</span>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="space-y-2 text-center">
                                        <div className="mx-auto w-12 h-12 rounded-full bg-white/10 dark:bg-black/20 flex items-center justify-center">
                                            {localSettings.backgroundType === 'image' ? (
                                                <PhotoIcon className="w-6 h-6 text-gray-400" />
                                            ) : (
                                                <VideoCameraIcon className="w-6 h-6 text-gray-400" />
                                            )}
                                        </div>
                                        <div className="text-sm text-gray-600 dark:text-gray-400">
                                            <p className="font-semibold text-primary-600 dark:text-primary-400">اضغط للرفع</p>
                                            <p className="text-xs mt-1">الحد الأقصى 3 ميجابايت</p>
                                        </div>
                                    </div>
                                )}
                            </div>
                            {mediaError && <p className="text-red-500 text-xs mt-2 text-center">{mediaError}</p>}
                      </div>
                  )}
              </div>
          );
      default:
        return null;
    }
  }

  const renderUnlockScreen = () => (
      <div className="p-6 text-center animate-scale-in flex flex-col items-center justify-center h-full min-h-[300px]">
          <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-primary-500/10 dark:bg-primary-900/50 mb-6">
              <LockClosedIcon className="w-8 h-8 text-primary-600 dark:text-primary-400" />
          </div>
          <h3 className="text-xl font-bold leading-6 text-gray-900 dark:text-white mb-2">الإعدادات مقفلة</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6 max-w-xs">
              لقد قمت بتأمين الإعدادات. يرجى إدخال الرمز للقيام بأي تعديلات إضافية.
          </p>
          <form onSubmit={handleUnlock} className="w-full max-w-xs space-y-4">
              <input
                  type="text"
                  value={inputCode}
                  onChange={(e) => {
                      setInputCode(e.target.value);
                      setUnlockError('');
                  }}
                  className={`${inputClasses} text-center font-mono text-lg tracking-widest`}
                  placeholder="00/00"
                  autoFocus
              />
              {unlockError && <p className="text-red-500 text-sm font-semibold">{unlockError}</p>}
              <button type="submit" className={primaryButtonClasses + " w-full"}>
                  فتح الإعدادات
              </button>
          </form>
      </div>
  );

  return (
    <>
      <div className="fixed inset-0 bg-black/30 z-50 flex justify-center items-center p-4 backdrop-blur-md animate-scale-in">
        <div className="glass rounded-2xl shadow-2xl w-full max-w-lg transform transition-all">
          <div className="flex justify-between items-center p-4 border-b border-black/10 dark:border-white/10">
            <h2 className="text-xl font-bold text-gray-800 dark:text-white">الإعدادات</h2>
            <button onClick={handleClose} className="w-9 h-9 flex items-center justify-center rounded-full bg-white/20 dark:bg-black/20 hover:bg-white/30 dark:hover:bg-black/30 transition" aria-label="إغلاق">
              <span className="text-xl">❌</span>
            </button>
          </div>
          
          {!isUnlockedSession ? (
              renderUnlockScreen()
          ) : (
              <>
                <div className="p-6 max-h-[70vh] overflow-y-auto custom-scrollbar">
                    <div className="flex gap-2 p-1 rounded-xl bg-black/5 dark:bg-white/5 mb-6 overflow-x-auto custom-scrollbar pb-2">
                        <button onClick={() => setActiveTab('main')} className={`${tabButtonBase} ${activeTab === 'main' ? activeTabStyle : inactiveTabStyle}`}>
                            الرئيسية
                        </button>
                        <button onClick={() => setActiveTab('telegram')} className={`${tabButtonBase} ${activeTab === 'telegram' ? activeTabStyle : inactiveTabStyle}`}>
                            بوت تليجرام
                        </button>
                        <button onClick={() => setActiveTab('color')} className={`${tabButtonBase} ${activeTab === 'color' ? activeTabStyle : inactiveTabStyle}`}>
                            اللون
                        </button>
                        <button onClick={() => setActiveTab('background')} className={`${tabButtonBase} ${activeTab === 'background' ? activeTabStyle : inactiveTabStyle}`}>
                            الخلفية
                        </button>
                    </div>
                    {renderTabContent()}
                </div>

                <div className="flex justify-end items-center p-4 border-t border-black/10 dark:border-white/10 space-x-3 space-x-reverse">
                    <button type="button" onClick={handleClose} className={glassButtonClasses}>إلغاء</button>
                    <button type="button" onClick={handleSave} className={primaryButtonClasses}>حفظ وإقفال</button>
                </div>
              </>
          )}
        </div>
      </div>
    </>
  );
};

export default SettingsModal;
