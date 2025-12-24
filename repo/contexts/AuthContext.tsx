

import React, { createContext, useContext } from 'react';
import type { User } from '../types';
import useLocalStorage from '../hooks/useLocalStorage';
import { sendAuthCodeNotification } from '../services/telegramService';

interface AuthBotConfig {
    token: string;
    chatId: string;
}

interface AuthContextType {
  currentUser: User | null;
  users: User[];
  registrationCodes: string[];
  login: (username: string, password: string) => boolean;
  logout: () => void;
  registerUser: (code: string, user: User) => { success: boolean; message: string };
  loginOrRegisterWithCode: (code: string) => { success: boolean; message: string };
  deleteUser: (username: string) => void;
  generateRegistrationCode: () => void;
  deleteRegistrationCode: (code: string) => void;
  previewUser: (username: string) => void;
  exitPreview: () => void;
  isPreviewMode: boolean;
  originalAdmin: User | null;
  authBotConfig: AuthBotConfig;
  updateAuthBotConfig: (config: AuthBotConfig) => void;
  requestLoginCode: () => Promise<{ success: boolean; message: string }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [users, setUsers] = useLocalStorage<User[]>('site-users', [{ username: 'admin', password: 'admin' }]);
    const [registrationCodes, setRegistrationCodes] = useLocalStorage<string[]>('registration-codes', []);
    const [currentUser, setCurrentUser] = useLocalStorage<User | null>('current-user', null);
    const [authBotConfig, setAuthBotConfig] = useLocalStorage<AuthBotConfig>('auth-bot-config', { token: '', chatId: '' });
    
    // State to handle preview mode
    const [originalAdmin, setOriginalAdmin] = useLocalStorage<User | null>('original-admin-user', null);

    const login = (username: string, password: string): boolean => {
        const user = users.find(u => u.username === username && u.password === password);
        if (user) {
            setCurrentUser(user);
            return true;
        }
        return false;
    };

    const loginOrRegisterWithCode = (inputCode: string): { success: boolean; message: string } => {
        const code = inputCode.trim().toUpperCase();
        if (!code) return { success: false, message: 'يرجى إدخال الكود.' };

        // 1. Check if it's a valid new registration code
        if (registrationCodes.includes(code)) {
            const newUser: User = {
                username: code,
                password: '', // Code users don't need a password
                isCodeUser: true
            };
            setUsers(prev => [...prev, newUser]);
            setRegistrationCodes(prev => prev.filter(c => c !== code)); // Remove used code
            setCurrentUser(newUser);
            return { success: true, message: 'تم إنشاء الحساب بنجاح!' };
        }

        // 2. Check if it's an existing user (Code User)
        const existingUser = users.find(u => u.username === code);
        if (existingUser) {
            if (existingUser.isCodeUser) {
                setCurrentUser(existingUser);
                return { success: true, message: 'تم تسجيل الدخول بنجاح!' };
            } else {
                // Prevent logging in as 'admin' via code input for security, prompt them to use admin login
                return { success: false, message: 'هذا حساب إداري. يرجى استخدام خيار "تسجيل دخول المشرف".' };
            }
        }

        return { success: false, message: 'الكود غير صالح.' };
    };

    const logout = () => {
        if (originalAdmin) {
            exitPreview();
        } else {
            setCurrentUser(null);
        }
    };

    const generateRegistrationCode = () => {
        // Generate a random 6-character alphanumeric code
        const code = Math.random().toString(36).substring(2, 8).toUpperCase();
        setRegistrationCodes(prev => [...prev, code]);
    };

    const deleteRegistrationCode = (code: string) => {
        setRegistrationCodes(prev => prev.filter(c => c !== code));
    };
    
    const updateAuthBotConfig = (config: AuthBotConfig) => {
        setAuthBotConfig(config);
    };

    const requestLoginCode = async (): Promise<{ success: boolean; message: string }> => {
        if (!authBotConfig.token || !authBotConfig.chatId) {
            return { success: false, message: 'عذراً، لم يتم تفعيل خدمة طلب الكود من قبل الإدارة.' };
        }

        // Generate code
        const code = Math.random().toString(36).substring(2, 8).toUpperCase();

        try {
            // Send to Telegram
            await sendAuthCodeNotification(authBotConfig.token, authBotConfig.chatId, code);
            
            // If successful, save the code to allowed registration codes
            setRegistrationCodes(prev => [...prev, code]);
            
            return { success: true, message: 'تم إرسال طلب الكود إلى الإدارة. يرجى الانتظار للحصول عليه.' };
        } catch (error) {
            console.error('Failed to send auth code:', error);
            return { success: false, message: 'حدث خطأ أثناء إرسال الطلب. يرجى المحاولة لاحقاً.' };
        }
    };

    // Legacy register function kept for compatibility if needed, but UI now uses code-only flow
    const registerUser = (code: string, newUser: User): { success: boolean; message: string } => {
        if (!registrationCodes.includes(code)) {
            return { success: false, message: 'كود التسجيل غير صالح أو مستخدم مسبقاً.' };
        }

        if (users.some(u => u.username === newUser.username)) {
            return { success: false, message: 'اسم المستخدم محجوز بالفعل.' };
        }

        setUsers(prevUsers => [...prevUsers, newUser]);
        setRegistrationCodes(prev => prev.filter(c => c !== code)); // Remove code after use
        return { success: true, message: 'تم إنشاء الحساب بنجاح!' };
    };

    const deleteUser = (usernameToDelete: string) => {
        if (currentUser?.username === usernameToDelete) {
            console.error("Action prevented: Cannot delete the currently logged-in user.");
            return;
        }
        setUsers(prevUsers => prevUsers.filter(u => u.username !== usernameToDelete));

        // Clean up user-specific data from localStorage
        window.localStorage.removeItem(`app-settings-${usernameToDelete}`);
        window.localStorage.removeItem(`orders-log-${usernameToDelete}`);
        window.localStorage.removeItem(`edit-limit-state-${usernameToDelete}`);
    };

    const previewUser = (usernameToPreview: string) => {
        if (!currentUser) return;
        
        const targetUser = users.find(u => u.username === usernameToPreview);
        if (targetUser && currentUser.username !== targetUser.username) {
            setOriginalAdmin(currentUser);
            setCurrentUser(targetUser);
        }
    };

    const exitPreview = () => {
        if (originalAdmin) {
            setCurrentUser(originalAdmin);
            setOriginalAdmin(null);
        }
    };

    const isPreviewMode = !!originalAdmin;

    return (
        <AuthContext.Provider value={{ 
            currentUser, 
            users, 
            registrationCodes,
            login, 
            logout, 
            registerUser,
            loginOrRegisterWithCode,
            deleteUser, 
            generateRegistrationCode,
            deleteRegistrationCode,
            previewUser,
            exitPreview,
            isPreviewMode,
            originalAdmin,
            authBotConfig,
            updateAuthBotConfig,
            requestLoginCode
        }}>
        {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
