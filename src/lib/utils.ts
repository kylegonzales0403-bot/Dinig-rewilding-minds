import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function contrastTextColor(color: string): '#170810' | '#FFFFFF' {
  let channels: number[] | null = null;
  const hex = color.match(/^#([\da-f]{3}|[\da-f]{6})$/i)?.[1];
  if (hex) {
    const expanded = hex.length === 3 ? [...hex].map((channel) => channel + channel).join('') : hex;
    channels = [0, 2, 4].map((index) => Number.parseInt(expanded.slice(index, index + 2), 16) / 255);
  } else {
    const hsl = color.match(/^hsl\(\s*([\d.]+)(?:deg)?[\s,]+([\d.]+)%[\s,]+([\d.]+)%\s*\)$/i);
    if (hsl) {
      const hue = ((Number(hsl[1]) % 360) + 360) % 360 / 60;
      const saturation = Number(hsl[2]) / 100;
      const lightness = Number(hsl[3]) / 100;
      const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
      const secondary = chroma * (1 - Math.abs((hue % 2) - 1));
      const sector = Math.floor(hue);
      const rgb = sector === 0 ? [chroma, secondary, 0]
        : sector === 1 ? [secondary, chroma, 0]
          : sector === 2 ? [0, chroma, secondary]
            : sector === 3 ? [0, secondary, chroma]
              : sector === 4 ? [secondary, 0, chroma]
                : [chroma, 0, secondary];
      const offset = lightness - chroma / 2;
      channels = rgb.map((channel) => channel + offset);
    }
  }
  if (!channels) return '#170810';

  const linear = channels.map((channel) => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
  const luminance = 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
  const darkLuminance = 0.0039;
  const darkContrast = (luminance + 0.05) / (darkLuminance + 0.05);
  const lightContrast = 1.05 / (luminance + 0.05);
  return darkContrast >= lightContrast ? '#170810' : '#FFFFFF';
}
