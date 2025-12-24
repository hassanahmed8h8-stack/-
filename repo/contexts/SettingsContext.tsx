

import React, { createContext, useContext, useEffect, useMemo } from 'react';
import type { Settings } from '../types';
import useUserLocalStorage from '../hooks/useUserLocalStorage';
import useLocalStorage from '../hooks/useLocalStorage';
import { hexToRgb } from '../utils/colorUtils';

interface SettingsContextType {
  settings: Settings;
  setSettings: React.Dispatch<React.SetStateAction<Settings>>;
  isSettingsLocked: boolean;
  setIsSettingsLocked: React.Dispatch<React.SetStateAction<boolean>>;
}

const defaultSettings: Settings = {
  theme: 'dark',
  primaryColor: '#DC2626', // darker red (red-600)
  logoUrl: 'https://mrkzgulfup.com/uploads/176359162413451.png',
  storeName: 'لايت ستور',
  telegramToken: '7388732821:AAEhksKp33Hh1z2XKgM3haR8sXJBvmeI2g0',
  telegramChatId: '6519028063',
  telegramMessageFormat: `*طلب جديد* #{orderId} 🔔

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
*التاريخ:* {date}`,
  backgroundType: 'gradient',
  backgroundMediaUrl: '',
};

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useUserLocalStorage<Settings>('app-settings', defaultSettings);
  // We use general useLocalStorage for the lock state so it persists globally/per browser
  const [isSettingsLocked, setIsSettingsLocked] = useLocalStorage<boolean>('settings-security-lock', false);

  useEffect(() => {
    const root = window.document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.theme]);
  
  useEffect(() => {
      const rootStyle = document.documentElement.style;
      const rgb = hexToRgb(settings.primaryColor);
      if (rgb) {
          // A simplified mapping to generate a color palette
          rootStyle.setProperty('--color-primary-500', `${rgb.r} ${rgb.g} ${rgb.b}`);
          rootStyle.setProperty('--color-primary-600', `${Math.max(0, rgb.r - 20)} ${Math.max(0, rgb.g - 20)} ${Math.max(0, rgb.b - 20)}`);
          rootStyle.setProperty('--color-primary-700', `${Math.max(0, rgb.r - 40)} ${Math.max(0, rgb.g - 40)} ${Math.max(0, rgb.b - 40)}`);
          rootStyle.setProperty('--color-primary-400', `${Math.min(255, rgb.r + 20)} ${Math.min(255, rgb.g + 20)} ${Math.min(255, rgb.b + 20)}`);
          rootStyle.setProperty('--color-primary-200', `${Math.min(255, rgb.r + 80)} ${Math.min(255, rgb.g + 80)} ${Math.min(255, rgb.b + 80)}`);
      }
  }, [settings.primaryColor]);

  return (
    <SettingsContext.Provider value={{ settings, setSettings, isSettingsLocked, setIsSettingsLocked }}>
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => {
  const context = useContext(SettingsContext);
  if (context === undefined) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
};