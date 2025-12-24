import React, { createContext, useContext, useEffect, useRef } from 'react';
import useUserLocalStorage from '../hooks/useUserLocalStorage';
import { hexToRgb, rgbToColorName } from '../utils/colorUtils';

interface AccessibilityContextType {
  isScreenReaderEnabled: boolean;
  toggleScreenReader: () => void;
  isColorInverted: boolean;
  toggleColorInvert: () => void;
  speak: (text: string, force?: boolean) => void;
}

const AccessibilityContext = createContext<AccessibilityContextType | undefined>(undefined);

export const AccessibilityProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isScreenReaderEnabled, setIsScreenReaderEnabled] = useUserLocalStorage('accessibility-screen-reader', false);
  const [isColorInverted, setIsColorInverted] = useUserLocalStorage('accessibility-color-invert', false);
  const speakTimeoutRef = useRef<number | null>(null);

  const speak = (text: string, force = false) => {
    if ((isScreenReaderEnabled || force) && text) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'ar-SA';
        utterance.rate = 1.1;
        window.speechSynthesis.speak(utterance);
    }
  };

  useEffect(() => {
    const root = window.document.documentElement;
    if (isColorInverted) {
      root.classList.add('invert-colors');
    } else {
      root.classList.remove('invert-colors');
    }
  }, [isColorInverted]);

  useEffect(() => {
    const handleGlobalSpeak = (event: Event) => {
        if (!isScreenReaderEnabled) return;
        if (speakTimeoutRef.current) return;

        const target = event.target as HTMLElement;
        let textToSpeak = '';
        let elementToRead: HTMLElement | null = target;

        // Traverse up to find a more meaningful element (e.g., a button containing an icon)
        for (let i = 0; i < 3 && elementToRead; i++) {
            const role = elementToRead.getAttribute('role');
            const tagName = elementToRead.tagName;
            if (tagName === 'BUTTON' || tagName === 'A' || role === 'button' || role === 'switch' || elementToRead.hasAttribute('aria-label')) {
                break;
            }
            elementToRead = elementToRead.parentElement;
        }
        
        if (!elementToRead) return;

        // Determine the text content
        textToSpeak = elementToRead.getAttribute('aria-label') || elementToRead.textContent || (elementToRead as HTMLInputElement).placeholder || '';
        textToSpeak = textToSpeak.replace(/\s+/g, ' ').trim();

        if (!textToSpeak) return;

        // Determine color description for specific elements
        let colorDescription = '';
        const style = window.getComputedStyle(elementToRead);
        const bgColor = style.backgroundColor;
        
        // Announce color for preset color swatches
        if (elementToRead.hasAttribute('aria-label') && elementToRead.getAttribute('aria-label')?.startsWith('Color #')) {
            const hex = elementToRead.getAttribute('aria-label')!.replace('Color ', '');
            const rgb = hexToRgb(hex);
            if (rgb) {
                textToSpeak = `اللون ${rgbToColorName(rgb.r, rgb.g, rgb.b)}`;
            }
        } 
        // Announce color for primary buttons
        else if (elementToRead.tagName === 'BUTTON' && bgColor && bgColor !== 'rgba(0, 0, 0, 0)') {
            const rgbMatch = bgColor.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
            if (rgbMatch) {
                const r = parseInt(rgbMatch[1], 10);
                const g = parseInt(rgbMatch[2], 10);
                const b = parseInt(rgbMatch[3], 10);
                // Avoid describing neutral colors to reduce noise
                if (!(r > 240 && g > 240 && b > 240) && !(r < 15 && g < 15 && b < 15) && !(r === g && r === b)) {
                     const colorName = rgbToColorName(r, g, b);
                     if (colorName) {
                         colorDescription = `، لونه ${colorName}`;
                     }
                }
            }
        }

        const finalUtterance = textToSpeak + colorDescription;
        if (finalUtterance) {
            speak(finalUtterance);
        }

        speakTimeoutRef.current = window.setTimeout(() => {
            speakTimeoutRef.current = null;
        }, 350);
    };

    if (isScreenReaderEnabled) {
        document.addEventListener('mouseover', handleGlobalSpeak);
        document.addEventListener('focusin', handleGlobalSpeak);
    }

    return () => {
        document.removeEventListener('mouseover', handleGlobalSpeak);
        document.removeEventListener('focusin', handleGlobalSpeak);
        if (speakTimeoutRef.current) {
            clearTimeout(speakTimeoutRef.current);
            speakTimeoutRef.current = null;
        }
        window.speechSynthesis.cancel();
    };
  }, [isScreenReaderEnabled]);


  const toggleScreenReader = () => {
    const enabling = !isScreenReaderEnabled;
    setIsScreenReaderEnabled(enabling);
    speak(enabling ? 'تم تفعيل نظام المكفوفين' : 'تم إيقاف نظام المكفوفين', true);
  };

  const toggleColorInvert = () => {
    const enabling = !isColorInverted;
    setIsColorInverted(enabling);
    speak(enabling ? 'تم تفعيل وضع عمى الألوان' : 'تم إيقاف وضع عمى الألوان', true);
  };

  return (
    <AccessibilityContext.Provider value={{ isScreenReaderEnabled, toggleScreenReader, isColorInverted, toggleColorInvert, speak }}>
      {children}
    </AccessibilityContext.Provider>
  );
};

export const useAccessibility = () => {
  const context = useContext(AccessibilityContext);
  if (context === undefined) {
    throw new Error('useAccessibility must be used within an AccessibilityProvider');
  }
  return context;
};
