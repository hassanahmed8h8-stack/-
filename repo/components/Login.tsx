

import React, { useState } from 'react';
import { useSettings } from '../contexts/SettingsContext';
import { useAuth } from '../contexts/AuthContext';
import { UserIcon, LockClosedIcon, KeyIcon } from './icons';

const Login: React.FC = () => {
  const { settings } = useSettings();
  const { login, loginOrRegisterWithCode, requestLoginCode } = useAuth();
  
  // Mode: 'code' for standard users, 'admin' for username/password
  const [mode, setMode] = useState<'code' | 'admin'>('code');
  
  // Admin Login States
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  
  // Code Login State
  const [accessCode, setAccessCode] = useState('');
  
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isRequestingCode, setIsRequestingCode] = useState(false);

  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!login(username, password)) {
      setError('اسم المستخدم أو كلمة المرور غير صحيحة.');
    }
  };

  const handleCodeLogin = (e: React.FormEvent) => {
      e.preventDefault();
      setError('');
      setSuccessMsg('');
      
      const result = loginOrRegisterWithCode(accessCode);
      
      if (result.success) {
          setSuccessMsg(result.message);
      } else {
          setError(result.message);
      }
  };

  const handleRequestCode = async () => {
      setIsRequestingCode(true);
      setError('');
      setSuccessMsg('');
      
      const result = await requestLoginCode();
      
      if (result.success) {
          setSuccessMsg(result.message);
      } else {
          setError(result.message);
      }
      setIsRequestingCode(false);
  };

  const switchMode = (newMode: 'code' | 'admin') => {
      setMode(newMode);
      setError('');
      setSuccessMsg('');
      setAccessCode('');
      setUsername('');
      setPassword('');
  }

  const inputClasses = "w-full pl-4 pr-12 py-3 rounded-xl shadow-inner-sm focus:ring-2 focus:ring-primary-400/80 focus:border-primary-400/0 text-gray-900 dark:text-white transition-all duration-200 placeholder:text-gray-400 dark:placeholder:text-gray-500 outline-none bg-white/20 dark:bg-black/20 border border-white/30 dark:border-white/10";
  const primaryButtonClasses = "w-full mt-4 bg-primary-600 text-white font-bold py-3 px-4 rounded-xl shadow-lg shadow-primary-500/30 hover:shadow-xl hover:shadow-primary-500/40 transition-all duration-300 disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 dark:focus:ring-offset-gray-800 transform hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99]";

  return (
    <div className="bg-white/20 dark:bg-black/30 backdrop-blur-2xl p-6 md:p-8 rounded-3xl shadow-2xl w-full max-w-sm transition-colors duration-300 border border-white/30 dark:border-white/10 animate-scale-in">
      <header className="text-center mb-8">
        <div className="flex flex-col items-center justify-center gap-4 mb-4">
          {settings.logoUrl && (
            <img src={settings.logoUrl} alt="Logo" className="max-h-20 w-auto object-contain" />
          )}
          <h1 className="text-gray-800 dark:text-gray-200 text-3xl font-bold">
            {settings.storeName || 'لوحة التحكم'}
          </h1>
        </div>
        <p className="text-gray-600 dark:text-gray-400 mt-2 font-medium">
            {mode === 'code' ? 'تسجيل الدخول بالكود' : 'تسجيل دخول المشرف'}
        </p>
      </header>

      {mode === 'code' ? (
           // Code Login Form
           <form onSubmit={handleCodeLogin} className="space-y-4 animate-scale-in">
                <div className="relative">
                    <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none">
                        <KeyIcon className="w-5 h-5 text-gray-400 dark:text-gray-500" />
                    </div>
                    <input
                        type="text"
                        value={accessCode}
                        onChange={(e) => setAccessCode(e.target.value.toUpperCase())}
                        placeholder="أدخل كود الدخول"
                        className={`${inputClasses} text-center tracking-widest font-mono text-lg`}
                        autoComplete="off"
                        autoFocus
                    />
                </div>
                {error && <p className="text-red-500 dark:text-red-400 text-sm text-center pt-1 bg-red-500/10 p-2 rounded-lg">{error}</p>}
                {successMsg && <p className="text-green-500 dark:text-green-400 text-sm text-center pt-1 bg-green-500/10 p-2 rounded-lg">{successMsg}</p>}
                
                <button type="submit" className={primaryButtonClasses}>
                    دخول
                </button>

                <button 
                    type="button" 
                    onClick={handleRequestCode}
                    disabled={isRequestingCode}
                    className="w-full mt-2 bg-white/10 text-primary-600 dark:text-primary-400 font-semibold py-2.5 px-4 rounded-xl hover:bg-white/20 transition-all duration-300 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                    {isRequestingCode ? 'جار الطلب...' : 'طلب كود دخول'}
                </button>

                <button 
                    type="button" 
                    onClick={() => switchMode('admin')} 
                    className="w-full text-sm text-gray-500 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400 mt-6 transition-colors"
                >
                    تسجيل دخول المشرف
                </button>
           </form>
      ) : (
          // Admin Login Form
          <form onSubmit={handleAdminLogin} className="space-y-4 animate-scale-in">
            <div className="relative">
                <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none">
                    <UserIcon className="w-5 h-5 text-gray-400 dark:text-gray-500" />
                </div>
                <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="اسم المستخدم"
                    className={inputClasses}
                    autoComplete="username"
                    autoFocus
                />
            </div>
            <div className="relative">
                <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none">
                    <LockClosedIcon className="w-5 h-5 text-gray-400 dark:text-gray-500" />
                </div>
                <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="كلمة المرور"
                    className={inputClasses}
                    autoComplete="current-password"
                />
            </div>
            {error && <p className="text-red-500 dark:text-red-400 text-sm text-center pt-1 bg-red-500/10 p-2 rounded-lg">{error}</p>}
            
            <button type="submit" className={primaryButtonClasses}>
                تسجيل الدخول
            </button>
            <button 
                type="button" 
                onClick={() => switchMode('code')} 
                className="w-full text-sm text-gray-500 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400 mt-6 transition-colors"
            >
                العودة للدخول بالكود
            </button>
        </form>
      )}
    </div>
  );
};

export default Login;
