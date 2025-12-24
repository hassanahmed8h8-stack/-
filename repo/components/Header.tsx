import React from 'react';
import { useSettings } from '../contexts/SettingsContext';

interface HeaderProps {
    onSettingsClick: () => void;
}

const Header: React.FC<HeaderProps> = ({ onSettingsClick }) => {
    const { settings } = useSettings();

    return (
        <header className="bg-white dark:bg-gray-800 shadow-md sticky top-0 z-10 transition-colors duration-300">
            <div className="container mx-auto px-4 md:px-6 py-3 flex justify-between items-center">
                <div className="flex items-center gap-3">
                    {settings.logoUrl ? (
                        <img src={settings.logoUrl} alt="Logo" className="h-10 w-auto" />
                    ) : (
                        <h1 className="text-2xl font-bold text-primary-600 dark:text-primary-400">
                            مدير الطلبات
                        </h1>
                    )}
                </div>
                <button
                    onClick={onSettingsClick}
                    className="p-2 rounded-full text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                    aria-label="الإعدادات"
                >
                    <span className="text-2xl">⚙️</span>
                </button>
            </div>
        </header>
    );
};

export default Header;
