import type { CSSProperties } from 'react';

export interface RestaurantTheme { accent: string }

export const DEFAULT_THEME: RestaurantTheme = { accent: '#8C5138' };
export const THEME_PRESETS = [
  { name: 'Cave', accent: '#8C5138' },
  { name: 'Forest', accent: '#25634C' },
  { name: 'Ocean', accent: '#315D93' },
  { name: 'Plum', accent: '#78466D' },
  { name: 'Slate', accent: '#46556A' },
];

export function normalizeRestaurantTheme(value: unknown): RestaurantTheme {
  const accent = value && typeof value === 'object' ? (value as Record<string, unknown>).accent : null;
  return { accent: typeof accent === 'string' && /^#[\da-f]{6}$/i.test(accent) ? accent.toUpperCase() : DEFAULT_THEME.accent };
}

function rgb(hex: string): number[] {
  return [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
}

function mix(color: string, target: string, amount: number): string {
  const a = rgb(color), b = rgb(target);
  return '#' + a.map((channel, i) => Math.round(channel + (b[i] - channel) * amount).toString(16).padStart(2, '0')).join('');
}

function luminance(color: string): number {
  const values = rgb(color).map((channel) => { const v = channel / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return values[0] * 0.2126 + values[1] * 0.7152 + values[2] * 0.0722;
}

export function contrastRatio(a: string, b: string): number {
  const values = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

function readable(color: string, background: string, target: string): string {
  for (let step = 0; step <= 100; step++) {
    const candidate = mix(color, target, step / 100);
    if (contrastRatio(candidate, background) >= 4.6) return candidate;
  }
  return target;
}

/** Scoped variables let a draft preview coexist with the published guest theme. */
export function restaurantThemeStyle(value: unknown): CSSProperties {
  const { accent } = normalizeRestaurantTheme(value);
  const cave = accent === DEFAULT_THEME.accent;
  const primary = readable(accent, '#FFFFFF', '#000000');
  const tone = (original: string, target: string, amount: number) => cave ? original : mix(accent, target, amount);
  const colors: Record<string, string> = {
    '--brand-primary': primary,
    '--brand-primary-hover': mix(primary, '#000000', 0.18),
    '--brand-accent-light': readable(accent, '#FFFFFF', '#000000'),
    '--brand-accent-dark': readable(accent, '#252D38', '#FFFFFF'),
    '--brand-bg': tone('#120F0D', '#101216', 0.94),
    '--brand-deep': tone('#0A0807', '#080A0D', 0.97),
    '--brand-surface': tone('#191512', '#16191E', 0.93),
    '--brand-raised': tone('#1C1815', '#1C2027', 0.89),
    '--brand-border': tone('#382E27', '#343B46', 0.82),
    '--brand-strong': tone('#4A2E1D', '#101216', 0.48),
    '--brand-accent': tone('#C6A477', '#FFFFFF', 0.55),
    '--brand-highlight': tone('#FFF1D1', '#FFFFFF', 0.88),
    '--brand-text': tone('#EFE4CF', '#FFFFFF', 0.86),
    '--brand-ink': tone('#2A1A10', '#0D1016', 0.77),
    '--brand-paper': tone('#E8DCC6', '#FFFFFF', 0.88),
    '--brand-paper-light': tone('#F8F2E6', '#FFFFFF', 0.95),
    '--brand-paper-edge': tone('#CEBC9E', '#FFFFFF', 0.72),
    '--brand-light-surface': tone('#FFF9F2', '#FFFFFF', 0.98),
    '--brand-paper-ink': tone('#5A3926', '#11141B', 0.6),
  };
  for (const [name, color] of Object.entries(colors)) colors[name + '-rgb'] = rgb(color).join(',');
  return colors as CSSProperties;
}
