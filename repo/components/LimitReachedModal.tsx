

import React, { useState } from 'react';
import { useEditLimit } from '../contexts/EditLimitContext';

interface LimitReachedModalProps {
  onClose: () => void;
}

const LimitReachedModal: React.FC<LimitReachedModalProps> = ({ onClose }) => {
    const { daysRemaining, resetEdits } = useEditLimit();
    const [code, setCode] = useState('');
    const [error, setError] = useState('');
    const [isUnlocked, setIsUnlocked] = useState(false);

    const handleUnlock = () => {
        setError('');
        const unlockCode = '90/90';
        if (code === unlockCode) {
            resetEdits();
            setIsUnlocked(true);
            setTimeout(() => {
                onClose();
            }, 1500); // Close modal after success animation
        } else {
            setError('الرمز غير صحيح. يرجى المحاولة مرة أخرى.');
        }
    };

    const inputClasses = "w-full text-center px-3 py-2.5 rounded-lg focus:ring-2 focus:ring-primary-400/80 focus:border-primary-400/0 text-gray-900 dark:text-white transition-all duration-200 placeholder:text-gray-400 dark:placeholder:text-gray-500 outline-none bg-white/20 dark:bg-black/20 border border-white/30 dark:border-white/10 shadow-inner-sm";
    const glassButtonClasses = "w-full px-5 py-2.5 rounded-xl transition-colors font-semibold bg-white/20 dark:bg-black/20 hover:bg-white/30 dark:hover:bg-black/30 text-gray-800 dark:text-gray-200";
    const primaryButtonClasses = "w-full px-5 py-2.5 bg-primary-600 text-white rounded-xl hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 dark:focus:ring-offset-gray-900/50 transition-colors font-semibold shadow-lg shadow-primary-500/30";


    return (
        <div className="fixed inset-0 bg-black/30 z-50 flex justify-center items-center p-4 backdrop-blur-md animate-scale-in">
            <div className="bg-white/20 dark:bg-black/30 backdrop-blur-2xl border border-white/30 dark:border-white/10 rounded-2xl shadow-2xl w-full max-w-md transform transition-all text-center">
                <div className="flex justify-end p-2">
                    <button onClick={onClose} className="w-9 h-9 flex items-center justify-center rounded-full bg-white/20 dark:bg-black/20 hover:bg-white/30 dark:hover:bg-black/30 transition" aria-label="إغلاق">
                        <span className="text-xl">❌</span>
                    </button>
                </div>
                
                <div className="p-6 pt-0">
                    {isUnlocked ? (
                        <div className="flex flex-col items-center justify-center text-green-500 animate-scale-in">
                             <span className="text-6xl mb-4">✅</span>
                             <h2 className="text-2xl font-bold text-gray-800 dark:text-white">تم الفتح بنجاح!</h2>
                             <p className="mt-2 text-gray-600 dark:text-gray-400">يمكنك الآن حفظ الإعدادات مرة أخرى.</p>
                        </div>
                    ) : (
                        <>
                            <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-500/10 dark:bg-red-900/50">
                                <span className="text-2xl text-red-600 dark:text-red-400" aria-hidden="true">🔒</span>
                            </div>
                            <h2 className="text-2xl font-bold text-gray-800 dark:text-white mt-4">تم الوصول للحد الأقصى</h2>
                            <p className="mt-2 text-gray-600 dark:text-gray-400">
                                لقد استخدمت كل التعديلات المجانية (3/3). سيتم تجديد تعديلاتك تلقائيًا بعد <span className="font-bold text-primary-600 dark:text-primary-400">{daysRemaining}</span> يوم.
                            </p>

                            <div className="mt-6">
                                <label htmlFor="dev-code" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    هل أنت المطور؟ أدخل الرمز للفتح
                                </label>
                                <input
                                    type="password"
                                    id="dev-code"
                                    value={code}
                                    onChange={(e) => setCode(e.target.value)}
                                    className={inputClasses}
                                    placeholder="••••••••"
                                />
                                {error && <p className="mt-2 text-sm text-red-600 dark:text-red-400">{error}</p>}
                            </div>

                            <div className="mt-6 flex flex-col sm:flex-row-reverse gap-3">
                                <button
                                    type="button"
                                    onClick={handleUnlock}
                                    className={primaryButtonClasses}
                                >
                                    فتح
                                </button>
                                <button
                                    type="button"
                                    onClick={onClose}
                                    className={glassButtonClasses}
                                >
                                    حسنًا
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

export default LimitReachedModal;