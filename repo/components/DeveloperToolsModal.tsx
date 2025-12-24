
import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useAccessibility } from '../contexts/AccessibilityContext';
import { CloseIcon, UserIcon, LockClosedIcon, TrashIcon, CodeBracketIcon, EyeIcon, KeyIcon, ShieldCheckIcon } from './icons';

interface DeveloperToolsModalProps {
  onClose: () => void;
}

const DEV_PASSWORD = 'hh2008hh@';

type Tab = 'users' | 'code' | 'registration' | 'authbot';

const DeveloperToolsModal: React.FC<DeveloperToolsModalProps> = ({ onClose }) => {
    // Lock Screen State
    const [devPassword, setDevPassword] = useState('');
    const [isUnlocked, setIsUnlocked] = useState(false);
    const [error, setError] = useState('');

    // Dashboard State
    const [activeTab, setActiveTab] = useState<Tab>('registration');
    const { speak } = useAccessibility();

    // Context Data
    const { 
        users, 
        deleteUser, 
        currentUser, 
        previewUser, 
        generateRegistrationCode, 
        deleteRegistrationCode, 
        registrationCodes, 
        authBotConfig, 
        updateAuthBotConfig 
    } = useAuth();

    // --- Local States for Inputs ---

    // 1. Edit Limit Code
    const [unlockCode, setUnlockCode] = useState('');
    const [saveCodeStatus, setSaveCodeStatus] = useState<string | null>(null);

    // 2. Auth Bot Config 
    // Initialize directly from context once to prevent overwrite while typing
    const [botToken, setBotToken] = useState('');
    const [botChatId, setBotChatId] = useState('');
    const [saveBotStatus, setSaveBotStatus] = useState<string | null>(null);

    // Initialize Data on Mount
    useEffect(() => {
        // Load Unlock Code
        const currentCode = localStorage.getItem('developer-unlock-code') || '90/90';
        setUnlockCode(currentCode);

        // Load Auth Bot Config (Only once when mounted)
        if (authBotConfig) {
            setBotToken(authBotConfig.token || '');
            setBotChatId(authBotConfig.chatId || '');
        }
    }, []); // Empty dependency array ensures this runs once and doesn't overwrite while typing

    // --- Handlers ---

    const handleClose = () => {
        speak('تم إغلاق أدوات المطور');
        onClose();
    };

    const handleUnlock = (e: React.FormEvent) => {
        e.preventDefault();
        if (devPassword === DEV_PASSWORD) {
            setIsUnlocked(true);
            setError('');
            speak('تم فتح أدوات المطور');
        } else {
            setError('كلمة المرور غير صحيحة');
            speak('كلمة المرور غير صحيحة');
        }
    };

    const handleGenerateCode = () => {
        generateRegistrationCode();
        speak('تم توليد كود جديد');
    };

    const handleCopyCode = (code: string) => {
        navigator.clipboard.writeText(code);
        speak('تم نسخ الكود');
    };

    const handleDeleteUser = (username: string) => {
        if (window.confirm(`هل أنت متأكد من حذف المستخدم "${username}"؟ سيتم حذف جميع بياناته بشكل دائم.`)) {
            deleteUser(username);
            speak(`تم حذف المستخدم ${username}`);
        }
    };

    const handleSaveUnlockCode = () => {
        if (!unlockCode.trim()) {
            setSaveCodeStatus('لا يمكن ترك الحقل فارغاً.');
            return;
        }
        localStorage.setItem('developer-unlock-code', unlockCode);
        setSaveCodeStatus('تم حفظ الكود بنجاح!');
        speak('تم حفظ الكود بنجاح');
        setTimeout(() => setSaveCodeStatus(null), 3000);
    };

    const handleSaveAuthBot = () => {
        updateAuthBotConfig({ token: botToken, chatId: botChatId });
        setSaveBotStatus('تم حفظ إعدادات البوت بنجاح!');
        speak('تم حفظ إعدادات البوت');
        setTimeout(() => setSaveBotStatus(null), 3000);
    };

    // --- Renderers ---

    const inputClasses = "w-full pl-4 pr-12 py-3 rounded-xl shadow-inner-sm focus:ring-2 focus:ring-primary-400/80 focus:border-primary-400/0 text-gray-900 dark:text-white transition-all duration-200 placeholder:text-gray-400 dark:placeholder:text-gray-500 outline-none bg-white/20 dark:bg-black/20 border border-white/30 dark:border-white/10";
    const primaryButtonClasses = "w-full px-5 py-2.5 bg-primary-600 text-white rounded-xl hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 dark:focus:ring-offset-gray-900/50 transition-colors font-semibold shadow-lg shadow-primary-500/30";
    const tabButtonBase = "flex-1 py-2 px-2 rounded-lg transition-all text-sm font-semibold duration-300 flex items-center justify-center gap-2 whitespace-nowrap min-w-[100px]";
    const activeTabStyle = "bg-white/60 dark:bg-black/40 shadow-md text-primary-600 dark:text-primary-300";
    const inactiveTabStyle = "text-gray-700 dark:text-gray-300 hover:bg-white/20 dark:hover:bg-black/20";

    const renderUnlockScreen = () => (
        <div className="p-6 text-center animate-scale-in">
            <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-yellow-500/10 dark:bg-yellow-900/50">
                <span className="text-2xl text-yellow-600 dark:text-yellow-400">🔒</span>
            </div>
            <h3 className="text-lg font-medium leading-6 text-gray-900 dark:text-white mt-4">أدوات المطور</h3>
            <div className="mt-2">
                <p className="text-sm text-gray-500 dark:text-gray-400">
                    هذه المنطقة محمية. يرجى إدخال كلمة المرور للمتابعة.
                </p>
            </div>
            <form onSubmit={handleUnlock} className="mt-4 space-y-4">
                 <div className="relative">
                    <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none">
                        <LockClosedIcon className="w-5 h-5 text-gray-400 dark:text-gray-500" />
                    </div>
                    <input
                        type="password"
                        value={devPassword}
                        onChange={(e) => setDevPassword(e.target.value)}
                        className={inputClasses}
                        placeholder="كلمة المرور"
                        autoFocus
                    />
                </div>
                {error && <p className="text-red-500 text-sm">{error}</p>}
                <button type="submit" className={primaryButtonClasses}>
                    دخول
                </button>
            </form>
        </div>
    );

    const renderRegistrationTab = () => (
        <div className="animate-scale-in">
             <div className="mb-6 text-center">
                <h3 className="text-lg font-semibold mb-2 text-gray-800 dark:text-white">أكواد التسجيل</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                    قم بتوليد كود وإعطائه للمستخدم الجديد ليتمكن من إنشاء حساب.
                </p>
                <button onClick={handleGenerateCode} className={primaryButtonClasses}>
                    توليد كود جديد
                </button>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto custom-scrollbar pr-2">
                {registrationCodes.length === 0 ? (
                     <div className="text-center py-4 text-gray-500 dark:text-gray-400 border border-dashed border-gray-300 dark:border-gray-700 rounded-lg">
                        لا توجد أكواد نشطة حالياً.
                    </div>
                ) : (
                    registrationCodes.map((code, index) => (
                        <div key={index} className="flex items-center justify-between bg-white/20 dark:bg-black/20 p-3 rounded-lg border border-white/10 dark:border-white/5">
                            <div className="font-mono font-bold text-lg tracking-wider text-gray-800 dark:text-white">
                                {code}
                            </div>
                            <div className="flex items-center gap-2">
                                <button 
                                    onClick={() => handleCopyCode(code)}
                                    className="p-2 rounded-lg bg-blue-500/20 text-blue-600 dark:text-blue-400 hover:bg-blue-500/30 transition-colors"
                                    title="نسخ الكود"
                                >
                                    📋
                                </button>
                                <button 
                                    onClick={() => deleteRegistrationCode(code)}
                                    className="p-2 rounded-lg bg-red-500/20 text-red-600 dark:text-red-400 hover:bg-red-500/30 transition-colors"
                                    title="حذف الكود"
                                >
                                    <TrashIcon className="w-5 h-5" />
                                </button>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );

    const renderUsersTab = () => (
         <div className="animate-scale-in">
            <h3 className="text-lg font-semibold mb-3 text-gray-800 dark:text-white">المستخدمون الحاليون ({users.length})</h3>
             <div className="max-h-80 overflow-y-auto custom-scrollbar space-y-2 pr-2">
                 {users.map(user => (
                     <div key={user.username} className="flex items-center justify-between gap-3 p-3 rounded-lg bg-white/10 dark:bg-black/20">
                         <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-primary-500/20 flex items-center justify-center text-primary-600 dark:text-primary-400">
                                <UserIcon className="w-6 h-6" />
                            </div>
                            <span className="text-gray-700 dark:text-gray-200 font-medium">{user.username}</span>
                         </div>
                         {currentUser && currentUser.username !== user.username && (
                             <div className="flex items-center gap-2">
                                <button 
                                    onClick={() => {
                                        previewUser(user.username);
                                        onClose();
                                    }}
                                    className="w-9 h-9 flex items-center justify-center rounded-lg text-gray-500 dark:text-gray-400 bg-white/10 hover:bg-blue-500/20 hover:text-blue-600 dark:bg-black/20 dark:hover:bg-blue-500/20 dark:hover:text-blue-400 transition-colors" 
                                    title="معاينة الحساب"
                                >
                                    <EyeIcon className="w-5 h-5" />
                                </button>
                                <button 
                                    onClick={() => handleDeleteUser(user.username)} 
                                    className="w-9 h-9 flex items-center justify-center rounded-lg text-gray-500 dark:text-gray-400 bg-white/10 hover:bg-red-500/20 hover:text-red-600 dark:bg-black/20 dark:hover:bg-red-500/20 dark:hover:text-red-400 transition-colors" 
                                    title="حذف الحساب"
                                >
                                    <TrashIcon className="w-5 h-5" />
                                </button>
                             </div>
                         )}
                     </div>
                 ))}
             </div>
        </div>
    );
    
    const renderCodeManagementTab = () => (
         <div className="animate-scale-in">
            <h3 className="text-lg font-semibold mb-4 text-gray-800 dark:text-white">إدارة كود التعديلات</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                هذا هو الكود الذي يستخدمه المطور لفتح نافذة "الحد الأقصى للتعديلات".
            </p>
            <div className="space-y-4">
                 <div className="relative">
                    <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none">
                        <CodeBracketIcon className="w-5 h-5 text-gray-400 dark:text-gray-500" />
                    </div>
                    <input
                        type="text"
                        value={unlockCode}
                        onChange={(e) => setUnlockCode(e.target.value)}
                        placeholder="أدخل الكود الجديد"
                        className={inputClasses}
                    />
                </div>
                 <button onClick={handleSaveUnlockCode} className={primaryButtonClasses}>
                    حفظ الكود
                </button>
                {saveCodeStatus && (
                    <p className="text-sm text-center text-green-600 dark:text-green-400">
                        {saveCodeStatus}
                    </p>
                )}
            </div>
        </div>
    );

    const renderAuthBotTab = () => (
        <div className="animate-scale-in">
           <h3 className="text-lg font-semibold mb-4 text-gray-800 dark:text-white">بوت كود التأكيد</h3>
           <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
               قم بإعداد البوت الذي سيستقبل طلبات الأكواد من المستخدمين الجدد.
           </p>
           <div className="space-y-4">
                <div className="relative">
                   <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none">
                       <ShieldCheckIcon className="w-5 h-5 text-gray-400 dark:text-gray-500" />
                   </div>
                   <input
                       type="password"
                       value={botToken}
                       onChange={(e) => setBotToken(e.target.value)}
                       placeholder="توكن البوت (Bot Token)"
                       className={inputClasses}
                   />
               </div>
               <div className="relative">
                   <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none">
                       <UserIcon className="w-5 h-5 text-gray-400 dark:text-gray-500" />
                   </div>
                   <input
                       type="text"
                       value={botChatId}
                       onChange={(e) => setBotChatId(e.target.value)}
                       placeholder="آيدي الشات (Chat ID)"
                       className={inputClasses}
                   />
               </div>
                <button onClick={handleSaveAuthBot} className={primaryButtonClasses}>
                   حفظ الإعدادات
               </button>
               {saveBotStatus && (
                   <p className="text-sm text-center text-green-600 dark:text-green-400">
                       {saveBotStatus}
                   </p>
               )}
           </div>
       </div>
   );

    return (
        <div className="fixed inset-0 bg-black/30 z-50 flex justify-center items-center p-4 backdrop-blur-md animate-scale-in">
            <div className="bg-white/20 dark:bg-black/30 backdrop-blur-2xl border border-white/30 dark:border-white/10 rounded-2xl shadow-2xl w-full max-w-md transform transition-all">
                <div className="flex justify-between items-center p-4 border-b border-black/10 dark:border-white/10">
                    <h2 className="text-xl font-bold text-gray-800 dark:text-white">أدوات المطور</h2>
                    <button onClick={handleClose} className="w-9 h-9 flex items-center justify-center rounded-full bg-white/20 dark:bg-black/20 hover:bg-white/30 dark:hover:bg-black/30 transition text-gray-800 dark:text-gray-200" aria-label="إغلاق">
                       <CloseIcon className="w-6 h-6" />
                    </button>
                </div>
                {/* Here is the critical fix: Conditional rendering */}
                {isUnlocked ? (
                     <div className="p-6">
                        <div className="flex gap-2 p-1 rounded-xl bg-black/5 dark:bg-white/5 mb-6 overflow-x-auto custom-scrollbar pb-2">
                            <button onClick={() => setActiveTab('registration')} className={`${tabButtonBase} ${activeTab === 'registration' ? activeTabStyle : inactiveTabStyle}`}>
                                <KeyIcon className="w-4 h-4" />
                                <span>الأكواد</span>
                            </button>
                            <button onClick={() => setActiveTab('users')} className={`${tabButtonBase} ${activeTab === 'users' ? activeTabStyle : inactiveTabStyle}`}>
                                <UserIcon className="w-4 h-4" />
                                <span>المستخدمين</span>
                            </button>
                            <button onClick={() => setActiveTab('code')} className={`${tabButtonBase} ${activeTab === 'code' ? activeTabStyle : inactiveTabStyle}`}>
                                <CodeBracketIcon className="w-4 h-4" />
                                <span>قفل التعديل</span>
                            </button>
                            <button onClick={() => setActiveTab('authbot')} className={`${tabButtonBase} ${activeTab === 'authbot' ? activeTabStyle : inactiveTabStyle}`}>
                                <ShieldCheckIcon className="w-4 h-4" />
                                <span>بوت التأكيد</span>
                            </button>
                        </div>
                        {activeTab === 'registration' && renderRegistrationTab()}
                        {activeTab === 'users' && renderUsersTab()}
                        {activeTab === 'code' && renderCodeManagementTab()}
                        {activeTab === 'authbot' && renderAuthBotTab()}
                    </div>
                ) : renderUnlockScreen()}
            </div>
        </div>
    );
};

export default DeveloperToolsModal;
