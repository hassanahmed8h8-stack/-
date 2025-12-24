import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useAccessibility } from '../contexts/AccessibilityContext';
import { CloseIcon, UserIcon, LockClosedIcon, TrashIcon } from './icons';

interface UserManagementModalProps {
  onClose: () => void;
}

const DEV_PASSWORD = 'hh2008hh@';

const UserManagementModal: React.FC<UserManagementModalProps> = ({ onClose }) => {
    const [devPassword, setDevPassword] = useState('');
    const [isUnlocked, setIsUnlocked] = useState(false);
    const [error, setError] = useState('');
    const { users, addUser, deleteUser, currentUser } = useAuth();
    const { speak } = useAccessibility();

    const [newUsername, setNewUsername] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [addUserStatus, setAddUserStatus] = useState<{message: string, type: 'success' | 'error'} | null>(null);
    
    const inputClasses = "w-full pl-4 pr-12 py-3 rounded-xl shadow-inner-sm focus:ring-2 focus:ring-primary-400/80 focus:border-primary-400/0 text-gray-900 dark:text-white transition-all duration-200 placeholder:text-gray-400 dark:placeholder:text-gray-500 outline-none bg-white/20 dark:bg-black/20 border border-white/30 dark:border-white/10";
    const primaryButtonClasses = "w-full px-5 py-2.5 bg-primary-600 text-white rounded-xl hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 dark:focus:ring-offset-gray-900/50 transition-colors font-semibold shadow-lg shadow-primary-500/30";

    const handleClose = () => {
        speak('تم إغلاق إدارة المستخدمين');
        onClose();
    };


    const handleUnlock = (e: React.FormEvent) => {
        e.preventDefault();
        if (devPassword === DEV_PASSWORD) {
            setIsUnlocked(true);
            setError('');
            speak('تم فتح قسم المطور');
        } else {
            setError('كلمة المرور غير صحيحة');
            speak('كلمة المرور غير صحيحة');
        }
    };

    const handleAddUser = (e: React.FormEvent) => {
        e.preventDefault();
        setAddUserStatus(null);
        if (!newUsername || !newPassword) {
            const msg = 'يرجى ملء جميع الحقول';
            setAddUserStatus({ message: msg, type: 'error' });
            speak(msg);
            return;
        }
        const success = addUser({ username: newUsername, password: newPassword });
        if (success) {
            const msg = `تمت إضافة المستخدم ${newUsername} بنجاح!`;
            setAddUserStatus({ message: msg, type: 'success' });
            speak(msg);
            setNewUsername('');
            setNewPassword('');
        } else {
            const msg = `المستخدم ${newUsername} موجود بالفعل.`;
            setAddUserStatus({ message: msg, type: 'error' });
            speak(msg);
        }
    };

    const handleDeleteUser = (username: string) => {
        if (window.confirm(`هل أنت متأكد من حذف المستخدم "${username}"؟ سيتم حذف جميع بياناته بشكل دائم.`)) {
            deleteUser(username);
            speak(`تم حذف المستخدم ${username}`);
        }
    };

    const renderUnlockScreen = () => (
        <div className="p-6 text-center">
            <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-yellow-500/10 dark:bg-yellow-900/50">
                <span className="text-2xl text-yellow-600 dark:text-yellow-400">⚠️</span>
            </div>
            <h3 className="text-lg font-medium leading-6 text-gray-900 dark:text-white mt-4">قسم خاص بالمطور</h3>
            <div className="mt-2">
                <p className="text-sm text-gray-500 dark:text-gray-400">
                    يرجى إدخال كلمة مرور المطور للوصول إلى قسم إدارة المستخدمين.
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
                        placeholder="كلمة مرور المطور"
                    />
                </div>
                {error && <p className="text-red-500 text-sm">{error}</p>}
                <button type="submit" className={primaryButtonClasses}>
                    دخول
                </button>
            </form>
        </div>
    );

    const renderUserManagement = () => (
        <div className="p-6">
            <h3 className="text-lg font-semibold mb-4 text-gray-800 dark:text-white">إضافة مستخدم جديد</h3>
            <form onSubmit={handleAddUser} className="space-y-4">
                <div className="relative">
                    <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none">
                        <UserIcon className="w-5 h-5 text-gray-400 dark:text-gray-500" />
                    </div>
                    <input
                        type="text"
                        value={newUsername}
                        onChange={(e) => setNewUsername(e.target.value)}
                        placeholder="اسم المستخدم الجديد"
                        className={inputClasses}
                    />
                </div>
                <div className="relative">
                    <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none">
                        <LockClosedIcon className="w-5 h-5 text-gray-400 dark:text-gray-500" />
                    </div>
                    <input
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="كلمة المرور الجديدة"
                        className={inputClasses}
                    />
                </div>
                <button type="submit" className={primaryButtonClasses}>
                    إضافة مستخدم
                </button>
                {addUserStatus && (
                    <p className={`text-sm text-center ${addUserStatus.type === 'success' ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                        {addUserStatus.message}
                    </p>
                )}
            </form>
            <div className="mt-6 pt-4 border-t border-black/10 dark:border-white/10">
                 <h3 className="text-lg font-semibold mb-3 text-gray-800 dark:text-white">المستخدمون الحاليون ({users.length})</h3>
                 <div className="max-h-40 overflow-y-auto custom-scrollbar space-y-2 pr-2">
                     {users.map(user => (
                         <div key={user.username} className="flex items-center justify-between gap-3 p-2 rounded-lg bg-white/10 dark:bg-black/20">
                             <div className="flex items-center gap-3">
                                <UserIcon className="w-5 h-5 text-gray-500 dark:text-gray-400" />
                                <span className="text-gray-700 dark:text-gray-300">{user.username}</span>
                             </div>
                             {currentUser && currentUser.username !== user.username && (
                                 <button
                                    onClick={() => handleDeleteUser(user.username)}
                                    className="w-8 h-8 flex items-center justify-center rounded-full text-gray-500 dark:text-gray-400 bg-white/10 hover:bg-red-500/20 hover:text-red-600 dark:bg-black/20 dark:hover:bg-red-500/20 dark:hover:text-red-400 transition-colors"
                                    aria-label={`حذف المستخدم ${user.username}`}
                                 >
                                    <TrashIcon className="w-5 h-5" />
                                 </button>
                             )}
                         </div>
                     ))}
                 </div>
            </div>
        </div>
    );

    return (
        <div className="fixed inset-0 bg-black/30 z-50 flex justify-center items-center p-4 backdrop-blur-md animate-scale-in">
            <div className="bg-white/20 dark:bg-black/30 backdrop-blur-2xl border border-white/30 dark:border-white/10 rounded-2xl shadow-2xl w-full max-w-md transform transition-all">
                <div className="flex justify-between items-center p-4 border-b border-black/10 dark:border-white/10">
                    <h2 className="text-xl font-bold text-gray-800 dark:text-white">إدارة المستخدمين</h2>
                    <button onClick={handleClose} className="w-9 h-9 flex items-center justify-center rounded-full bg-white/20 dark:bg-black/20 hover:bg-white/30 dark:hover:bg-black/30 transition text-gray-800 dark:text-gray-200" aria-label="إغلاق">
                       <CloseIcon className="w-6 h-6" />
                    </button>
                </div>
                {isUnlocked ? renderUserManagement() : renderUnlockScreen()}
            </div>
        </div>
    );
};

export default UserManagementModal;