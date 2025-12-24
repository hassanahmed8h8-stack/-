
export const hexToRgb = (hex: string): { r: number; g: number; b: number } | null => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16),
      }
    : null;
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

const colorMap: { name: string; r: number; g: number; b: number }[] = [
    { name: 'أحمر', r: 255, g: 0, b: 0 },
    { name: 'أخضر', r: 0, g: 128, b: 0 },
    { name: 'أزرق', r: 0, g: 0, b: 255 },
    { name: 'أبيض', r: 255, g: 255, b: 255 },
    { name: 'أسود', r: 0, g: 0, b: 0 },
    { name: 'أصفر', r: 255, g: 255, b: 0 },
    { name: 'برتقالي', r: 255, g: 165, b: 0 },
    { name: 'بنفسجي', r: 128, g: 0, b: 128 },
    { name: 'وردي', r: 255, g: 105, b: 180 },
    { name: 'بني', r: 165, g: 42, b: 42 },
    { name: 'رمادي', r: 128, g: 128, b: 128 },
    { name: 'سماوي', r: 0, g: 255, b: 255 },
    { name: 'أزرق داكن', r: 0, g: 0, b: 139 },
    { name: 'أخضر فاتح', r: 144, g: 238, b: 144 },
    { name: 'أحمر قاني', r: 220, g: 20, b: 60 },
    { name: 'أرجواني', r: 218, g: 112, b: 214 },
    { name: 'أزرق سماوي', r: 135, g: 206, b: 235 },
];

const colorDistance = (c1: {r: number, g: number, b: number}, c2: {r: number, g: number, b: number}): number => {
    return Math.sqrt(
        Math.pow(c1.r - c2.r, 2) +
        Math.pow(c1.g - c2.g, 2) +
        Math.pow(c1.b - c2.b, 2)
    );
};

export const rgbToColorName = (r: number, g: number, b: number): string => {
    if (r === undefined || g === undefined || b === undefined) return '';

    let closestColorName = '';
    let minDistance = Infinity;

    for (const color of colorMap) {
        const distance = colorDistance({ r, g, b }, color);
        if (distance < minDistance) {
            minDistance = distance;
            closestColorName = color.name;
        }
    }

    // If the closest match is still too far, use a more generic description based on hue
    if (minDistance > 100) {
        const hsv = rgbToHsv(r, g, b);
        if (hsv.s < 15) return 'رمادي';
        
        const hue = hsv.h;
        if (hue >= 330 || hue < 20) return 'أحمر';
        if (hue >= 20 && hue < 50) return 'برتقالي';
        if (hue >= 50 && hue < 70) return 'أصفر';
        if (hue >= 70 && hue < 160) return 'أخضر';
        if (hue >= 160 && hue < 200) return 'سماوي';
        if (hue >= 200 && hue < 260) return 'أزرق';
        if (hue >= 260 && hue < 330) return 'بنفسجي';
    }

    return closestColorName;
};
