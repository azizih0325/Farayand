/**
 * فرایند ارزشیابی — ظاهر و تم Farayand (Theme Studio)
 * ------------------------------------------------------------------
 * ۱۲ تم مدرن Farayand (روشن + تاریک)، موتور تنظیم شعاع و تراکم،
 * و نقشه فونت‌های فارسی آفلاین. این ماژول پلتفرم‌بی‌باران است و
 * فقط پالت و متغیرهای CSS تولید می‌کند.
 */
import type { FarayandAppearanceSettings } from './types';

type Palette = {
  canvas: string;
  surface: string;
  soft: string;
  line: string;
  ink: string;
  muted: string;
  primary: string;
  primaryHover: string;
  accent: string;
  sidebar: string;
  shadow: string;
};

const T = (
  canvas: string,
  surface: string,
  soft: string,
  line: string,
  ink: string,
  muted: string,
  primary: string,
  primaryHover: string,
  accent: string,
  sidebar: string,
  shadow: string,
): Palette => ({ canvas, surface, soft, line, ink, muted, primary, primaryHover, accent, sidebar, shadow });

/** ۱۲ تم Farayand — همهٔ توکن‌های CSS */
export const FARAYAND_THEMES: {
  id: string;
  name: string;
  tag: string;
  preview: string[];
  light: Palette;
  dark: Palette;
}[] = [
  {
    id: 'aurora',
    name: 'شفق',
    tag: 'فیروزه‌ای / بنفش',
    preview: ['#0f766e', '#7c3aed', '#f4fbfa'],
    light: T('#f4fbfa', '#ffffff', '#eaf5f4', '#d5e8e6', '#0f2a2a', '#557072', '#0f766e', '#0c655f', '#8b5cf6', '#fbfefe', 'rgba(15,118,110,.12)'),
    dark: T('#080f14', '#101b21', '#16262e', '#23373f', '#e8f1f1', '#9db3b5', '#2dd4bf', '#5eead4', '#a78bfa', '#0c161c', 'rgba(0,0,0,.55)'),
  },
  {
    id: 'midnight',
    name: 'نیمه‌شب',
    tag: 'سرمه‌ای / آبی الکتریک',
    preview: ['#1d4ed8', '#06b6d4', '#0b1220'],
    light: T('#f5f8ff', '#ffffff', '#eef3fe', '#dbe4f7', '#101a34', '#5a6785', '#1d4ed8', '#1a44bd', '#06b6d4', '#fbfcff', 'rgba(29,78,216,.12)'),
    dark: T('#080d18', '#0f1730', '#131f3c', '#22304f', '#e6ecff', '#9aa8c7', '#3b82f6', '#60a5fa', '#22d3ee', '#0b1228', 'rgba(0,0,0,.6)'),
  },
  {
    id: 'emerald',
    name: 'زمرد',
    tag: 'سبز / لیمویی',
    preview: ['#059669', '#84cc16', '#f2fbf5'],
    light: T('#f3fbf5', '#ffffff', '#e9f7ed', '#d3ead9', '#0e2417', '#4f6b57', '#059669', '#047857', '#84cc16', '#fbfefc', 'rgba(5,150,105,.12)'),
    dark: T('#07120c', '#0e1c14', '#13271b', '#1f3a28', '#e7f6ec', '#9ab9a5', '#10b981', '#34d399', '#a3e635', '#0b1710', 'rgba(0,0,0,.55)'),
  },
  {
    id: 'sunset',
    name: 'غروب',
    tag: 'نارنجی / سرخابی',
    preview: ['#ea580c', '#e11d48', '#fff8f4'],
    light: T('#fff8f4', '#ffffff', '#fdeee7', '#f7dccd', '#331a10', '#7a5a4c', '#ea580c', '#c2410c', '#e11d48', '#fffcfa', 'rgba(234,88,12,.13)'),
    dark: T('#150b07', '#21120c', '#2b1810', '#3f251a', '#ffece1', '#c2a294', '#f97316', '#fb923c', '#fb7185', '#1a0f0a', 'rgba(0,0,0,.6)'),
  },
  {
    id: 'royal',
    name: 'شاهانه',
    tag: 'بنفش / طلایی',
    preview: ['#6d28d9', '#d97706', '#f9f7ff'],
    light: T('#f9f7ff', '#ffffff', '#f1ecff', '#e0d7fb', '#1c1235', '#635a80', '#6d28d9', '#5b21b6', '#d97706', '#fdfcff', 'rgba(109,40,217,.12)'),
    dark: T('#0c0818', '#150e28', '#1c1435', '#2b2050', '#efe9ff', '#a79dc4', '#8b5cf6', '#a78bfa', '#fbbf24', '#120c22', 'rgba(0,0,0,.6)'),
  },
  {
    id: 'graphite',
    name: 'گرافیت',
    tag: 'خنثی / مدرن',
    preview: ['#334155', '#64748b', '#f8fafc'],
    light: T('#f7f9fb', '#ffffff', '#eef1f5', '#dde3ea', '#111a24', '#5b6774', '#334155', '#243244', '#0ea5e9', '#fcfdfe', 'rgba(51,65,85,.12)'),
    dark: T('#0a0e13', '#12171e', '#181f28', '#26303c', '#e8edf3', '#9aa6b4', '#94a3b8', '#cbd5e1', '#38bdf8', '#0e131a', 'rgba(0,0,0,.6)'),
  },
  {
    id: 'ocean',
    name: 'اقیانوس',
    tag: 'آبی / فیروزه',
    preview: ['#0284c7', '#14b8a6', '#eff6ff'],
    light: T('#eff6ff', '#ffffff', '#e0f2fe', '#bae6fd', '#0c1e31', '#4b6b85', '#0284c7', '#0369a1', '#14b8a6', '#f7fbff', 'rgba(2,132,199,.12)'),
    dark: T('#051221', '#0c1d31', '#102840', '#1d3a55', '#e7f3ff', '#93b0c8', '#0ea5e9', '#38bdf8', '#2dd4bf', '#091726', 'rgba(0,0,0,.55)'),
  },
  {
    id: 'rose',
    name: 'گل‌سرخ',
    tag: 'سرخابی / صورتی',
    preview: ['#e11d48', '#fb7185', '#fff1f2'],
    light: T('#fff1f2', '#ffffff', '#ffe4e6', '#fecdd3', '#3a1015', '#8a5460', '#e11d48', '#be123c', '#fb7185', '#fff5f6', 'rgba(225,29,72,.12)'),
    dark: T('#180a0e', '#221118', '#2a1720', '#3d2229', '#ffe9ec', '#b08088', '#f43f5e', '#fb7185', '#fda4af', '#1a0d12', 'rgba(0,0,0,.6)'),
  },
  {
    id: 'forest',
    name: 'جنگل',
    tag: 'سبزِ تیره / شن',
    preview: ['#166534', '#ca8a04', '#f6fdf3'],
    light: T('#f6fdf3', '#ffffff', '#ecfbe6', '#d1ecc8', '#102312', '#4a6b4a', '#166534', '#15803d', '#ca8a04', '#fbfefa', 'rgba(22,101,52,.12)'),
    dark: T('#08120a', '#0f1f11', '#142b18', '#1f3d24', '#e8f6e5', '#8fae88', '#22c55e', '#4ade80', '#eab308', '#0b170d', 'rgba(0,0,0,.55)'),
  },
  {
    id: 'slate',
    name: 'گل‌سنگ',
    tag: 'خاکستری / نارنجی ملایم',
    preview: ['#475569', '#f97316', '#f8fafc'],
    light: T('#f8fafc', '#ffffff', '#f1f5f9', '#e2e8f0', '#0f172a', '#5b6774', '#475569', '#334155', '#f97316', '#fcfdfe', 'rgba(71,85,105,.12)'),
    dark: T('#0b1017', '#131b24', '#1a232e', '#27333f', '#eef3f8', '#9aa6b4', '#64748b', '#94a3b8', '#fb923c', '#0f151d', 'rgba(0,0,0,.6)'),
  },
  {
    id: 'plum',
    name: 'بهی',
    tag: 'بنفشِ تیره / رز',
    preview: ['#7c3aed', '#e879f9', '#faf5ff'],
    light: T('#faf5ff', '#ffffff', '#f3e8ff', '#e9d5ff', '#241135', '#6d5a80', '#7c3aed', '#6d28d9', '#e879f9', '#fdfbff', 'rgba(124,58,237,.12)'),
    dark: T('#0d0817', '#160e28', '#1e1438', '#2c1e4d', '#f3e8ff', '#a78bc4', '#8b5cf6', '#a78bfa', '#e879f9', '#140c24', 'rgba(0,0,0,.6)'),
  },
  {
    id: 'gold',
    name: 'طلا',
    tag: 'طلایی / قهوه‌ای',
    preview: ['#b45309', '#92400e', '#fffbeb'],
    light: T('#fffbeb', '#ffffff', '#fef3c7', '#fde68a', '#2a1c05', '#7a5a2c', '#b45309', '#92400e', '#d97706', '#fffdf5', 'rgba(180,83,9,.12)'),
    dark: T('#15100a', '#1f160c', '#2a1e10', '#3a2818', '#fdf2d9', '#c2a06a', '#d97706', '#fbbf24', '#f59e0b', '#1a130c', 'rgba(0,0,0,.6)'),
  },
];

/** فونت‌های فارسی آفلاین Farayand */
export const FARAYAND_FONTS: { id: string; name: string; sample: string }[] = [
  { id: 'vazirmatn', name: 'وزیرمتن', sample: 'الف ب ج د' },
  { id: 'shabnam', name: 'شبنم', sample: 'الف ب ج د' },
  { id: 'sahel', name: 'ساحل', sample: 'الف ب ج د' },
  { id: 'samim', name: 'صمیم', sample: 'الف ب ج د' },
  { id: 'tanha', name: 'تنها', sample: 'الف ب ج د' },
  { id: 'parastoo', name: 'پرستو', sample: 'الف ب ج د' },
  { id: 'gandom', name: 'گندم', sample: 'الف ب ج د' },
  { id: 'estedad', name: 'استعداد', sample: 'الف ب ج د' },
  { id: 'noto-naskh', name: 'نوتو نسخ', sample: 'الف ب ج د' },
  { id: 'noto-sans', name: 'نوتو sans', sample: 'الف ب ج د' },
];

/** مقیاس تراکم */
export const FARAYAND_DENSITY: { id: 'compact' | 'comfortable' | 'spacious'; label: string; spacing: number }[] = [
  { id: 'compact', label: 'فشرده', spacing: 4 },
  { id: 'comfortable', label: 'راحتی', spacing: 8 },
  { id: 'spacious', label: 'جادار', spacing: 14 },
];

/** مجموعه CSS variables برای یک تم و وضعیت روشن/تاریک */
export function themeCssVars(themeId: string, dark: boolean): Record<string, string> {
  const theme = FARAYAND_THEMES.find((t) => t.id === themeId) || FARAYAND_THEMES[0];
  const p = dark ? theme.dark : theme.light;
  return {
    '--ui-canvas': p.canvas,
    '--ui-surface': p.surface,
    '--ui-soft': p.soft,
    '--ui-line': p.line,
    '--ui-ink': p.ink,
    '--ui-muted': p.muted,
    '--ui-primary': p.primary,
    '--ui-primary-hover': p.primaryHover,
    '--ui-accent': p.accent,
    '--ui-sidebar': p.sidebar,
    '--ui-shadow': p.shadow,
    '--ui-radius': '12px',
  };
}

/** هم‌اهنگ‌کردن تنظیمات ظاهری */
export function sanitizeAppearance(input: Partial<FarayandAppearanceSettings>): FarayandAppearanceSettings {
  const themeId = input.themeId && FARAYAND_THEMES.some((t) => t.id === input.themeId) ? input.themeId : 'aurora';
  const fontFamily = input.fontFamily && FARAYAND_FONTS.some((f) => f.id === input.fontFamily) ? input.fontFamily : 'vazirmatn';
  const density = input.density === 'compact' || input.density === 'spacious' ? input.density : 'comfortable';
  const darkMode = input.darkMode === 'light' || input.darkMode === 'dark' ? input.darkMode : 'auto';
  const radius = typeof input.radius === 'number' ? Math.max(0, Math.min(32, input.radius)) : 12;
  return { themeId, fontFamily, density, radius, darkMode };
}
