
import React, { useState, useEffect } from 'react';

// --- Color Conversion Utilities ---
const rgbToHex = (r: number, g: number, b: number): string => {
  const toHex = (c: number) => ('0' + Math.round(c).toString(16)).slice(-2);
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
};

const hexToRgb = (hex: string): { r: number; g: number; b: number } | null => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16),
  } : null;
};

const rgbToHsv = (r: number, g: number, b: number): { h: number; s: number; v: number } => {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s, v = max;
  const d = max - min;
  s = max === 0 ? 0 : d / max;
  if (max !== min) {
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }
  return { h: h * 360, s: s * 100, v: v * 100 };
};

const hsvToRgb = (h: number, s: number, v: number): { r: number; g: number; b: number } => {
  s /= 100; v /= 100;
  let r = 0, g = 0, b = 0;
  const i = Math.floor(h / 60);
  const f = h / 60 - i;
  const p = v * (1 - s);
  const q = v * (1 - f * s);
  const t = v * (1 - (1 - f) * s);
  switch (i % 6) {
    case 0: r = v; g = t; b = p; break;
    case 1: r = q; g = v; b = p; break;
    case 2: r = p; g = v; b = t; break;
    case 3: r = p; g = q; b = v; break;
    case 4: r = t; g = p; b = v; break;
    case 5: r = v; g = p; b = q; break;
  }
  return { r: r * 255, g: g * 255, b: b * 255 };
};


// --- Color Slider Component ---
interface ColorSliderProps {
    label: string;
    value: number;
    max: number;
    onChange: (value: number) => void;
    background: string;
}

const ColorSlider: React.FC<ColorSliderProps> = ({ label, value, max, onChange, background }) => {
    const thumbPosition = `calc(${(value / max * 100)}% - 14px)`;
    return (
        <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">{label}</label>
            <div className="relative h-7 mt-1 group flex items-center">
                <input 
                    type="range" 
                    min="0" 
                    max={max} 
                    value={value} 
                    onChange={e => onChange(Number(e.target.value))} 
                    className="absolute w-full h-full opacity-0 cursor-pointer z-10"
                />
                <div className="w-full h-3 rounded-full" style={{ background }} />
                <div 
                    className="absolute top-1/2 -translate-y-1/2 w-7 h-7 bg-white rounded-full shadow-lg border-4 border-white/80 dark:border-gray-300/80 pointer-events-none ring-1 ring-black/10 transition-transform" 
                    style={{ left: thumbPosition, transform: 'translateX(0)' }}
                ></div>
            </div>
        </div>
    );
};


// --- Main Color Picker Component ---
interface ColorPickerProps {
  color: string;
  onChange: (color: string) => void;
}

const PRESET_COLORS = ['#EF4444', '#F97316', '#84CC16', '#10B981', '#06B6D4', '#3B82F6', '#8B5CF6', '#EC4899'];

const ColorPicker: React.FC<ColorPickerProps> = ({ color, onChange }) => {
  const [hsv, setHsv] = useState({ h: 0, s: 100, v: 100 });

  useEffect(() => {
    const rgb = hexToRgb(color);
    if (rgb) {
      setHsv(rgbToHsv(rgb.r, rgb.g, rgb.b));
    }
  }, [color]);

  const handleHsvChange = (newHsv: Partial<{ h: number; s: number; v: number }>) => {
    const updatedHsv = { ...hsv, ...newHsv };
    setHsv(updatedHsv);
    const { r, g, b } = hsvToRgb(updatedHsv.h, updatedHsv.s, updatedHsv.v);
    onChange(rgbToHex(r, g, b));
  };
  
  const hueBackground = `linear-gradient(to right, #f00 0%, #ff0 17%, #0f0 33%, #0ff 50%, #00f 67%, #f0f 83%, #f00 100%)`;
  
  const satRgb = hsvToRgb(hsv.h, 100, hsv.v);
  const satColor = `rgb(${satRgb.r}, ${satRgb.g}, ${satRgb.b})`;
  const saturationBackground = `linear-gradient(to right, hsl(0, 0%, ${hsv.v}%) 0%, ${satColor} 100%)`;
  
  const valRgb = hsvToRgb(hsv.h, hsv.s, 100);
  const valColor = `rgb(${valRgb.r}, ${valRgb.g}, ${valRgb.b})`;
  const valueBackground = `linear-gradient(to right, #000 0%, ${valColor} 100%)`;

  return (
    <div className="space-y-4">
      <ColorSlider 
        label="تدرج اللون"
        value={hsv.h}
        max={359}
        onChange={h => handleHsvChange({ h })}
        background={hueBackground}
      />
      <ColorSlider 
        label="تشبع اللون"
        value={hsv.s}
        max={100}
        onChange={s => handleHsvChange({ s })}
        background={saturationBackground}
      />
      <ColorSlider 
        label="السطوع"
        value={hsv.v}
        max={100}
        onChange={v => handleHsvChange({ v })}
        background={valueBackground}
      />
      
      <div className="pt-2">
        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">الاقتراحات</label>
        <div className="grid grid-cols-8 gap-2 mt-2">
          {PRESET_COLORS.map(c => (
            <button 
              key={c}
              className="w-full aspect-square rounded-full border-2 border-white/50 dark:border-gray-900/50 shadow-sm transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 dark:focus:ring-offset-gray-800"
              style={{ backgroundColor: c }}
              onClick={() => onChange(c)}
              aria-label={`Color ${c}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default ColorPicker;