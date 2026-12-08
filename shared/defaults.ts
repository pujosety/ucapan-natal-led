import type { AppSettings, TemplateMeta, ThemeId } from './types';

export const TEMPLATE_CATALOG: TemplateMeta[] = [
  {
    id: 'classic-ornament',
    name: 'Ornamen Emas Klasik',
    description: 'Bingkai mewah bernuansa emas Natal dengan foto medali berbingkai cahaya.',
    badge: 'Klasik',
    accentHint: '#f5c451',
  },
  {
    id: 'polaroid-snow',
    name: 'Polaroid Salju Hangat',
    description: 'Foto bergaya polaroid miring lembut dengan tulisan tangan dan nuansa intim.',
    badge: 'Hangat',
    accentHint: '#f97316',
  },
  {
    id: 'split-editorial',
    name: 'Split Layar Lebar',
    description: 'Foto besar di satu sisi dan tipografi ucapan ekstra jelas di sisi lain—ideal untuk LED jarak jauh.',
    badge: 'LED Jelas',
    accentHint: '#eab308',
  },
  {
    id: 'glass-card',
    name: 'Kristal Glassmorphism',
    description: 'Kartu kaca transparan modern di atas pendaran bokeh lampu Natal.',
    badge: 'Modern',
    accentHint: '#38bdf8',
  },
  {
    id: 'winter-postcard',
    name: 'Kartu Pos Musim Dingin',
    description: 'Desain kartu pos meriah lengkap dengan prangko Natal dan bingkai strip perayaan.',
    badge: 'Meriah',
    accentHint: '#ef4444',
  },
  {
    id: 'spotlight-stage',
    name: 'Panggung Cahaya Natal',
    description: 'Foto tersorot spotlight panggung di tengah dengan pita ucapan sinematik di bawah.',
    badge: 'Sinematik',
    accentHint: '#fde047',
  },
];

export interface ThemePreset {
  id: ThemeId;
  name: string;
  description: string;
  bgGradient: string;
  primaryColor: string;
  accentColor: string;
  surfaceBg: string;
  textColor: string;
  mutedTextColor: string;
  particleColor: string;
}

export const THEME_PRESETS: Record<ThemeId, ThemePreset> = {
  'classic-red-gold': {
    id: 'classic-red-gold',
    name: 'Crimson & Gold Klasik',
    description: 'Merah beludru hangat berpadu kilau emas Natal.',
    bgGradient: 'radial-gradient(circle at 20% 20%, #7f1d1d 0%, #450a0a 48%, #1a0404 100%)',
    primaryColor: '#b91c1c',
    accentColor: '#f5c451',
    surfaceBg: 'rgba(69, 10, 10, 0.72)',
    textColor: '#fffbeb',
    mutedTextColor: '#fde68a',
    particleColor: '#fef08a',
  },
  'winter-frost': {
    id: 'winter-frost',
    name: 'Winter Frost Blue',
    description: 'Biru malam musim dingin dengan kilau es perak.',
    bgGradient: 'radial-gradient(circle at 75% 15%, #1e3a8a 0%, #0f172a 55%, #020617 100%)',
    primaryColor: '#1d4ed8',
    accentColor: '#7dd3fc',
    surfaceBg: 'rgba(15, 23, 42, 0.72)',
    textColor: '#f8fafc',
    mutedTextColor: '#bae6fd',
    particleColor: '#e0f2fe',
  },
  'midnight-emerald': {
    id: 'midnight-emerald',
    name: 'Midnight Emerald',
    description: 'Hijau cemara elegan dengan aksen champagne gold.',
    bgGradient: 'radial-gradient(circle at 30% 25%, #065f46 0%, #064e3b 45%, #022c22 100%)',
    primaryColor: '#047857',
    accentColor: '#fcd34d',
    surfaceBg: 'rgba(2, 44, 34, 0.74)',
    textColor: '#ecfdf5',
    mutedTextColor: '#a7f3d0',
    particleColor: '#fde68a',
  },
  'minimalist-ivory': {
    id: 'minimalist-ivory',
    name: 'Minimalist Warm Ivory',
    description: 'Nuansa krem hangat elegan dengan tipografi kontras tinggi.',
    bgGradient: 'radial-gradient(circle at 50% 20%, #44403c 0%, #292524 55%, #1c1917 100%)',
    primaryColor: '#a8a29e',
    accentColor: '#fbbf24',
    surfaceBg: 'rgba(28, 25, 23, 0.76)',
    textColor: '#fafaf9',
    mutedTextColor: '#e7e5e4',
    particleColor: '#fef3c7',
  },
  'festive-neon': {
    id: 'festive-neon',
    name: 'Festive Electric Night',
    description: 'Kontras tinggi penuh warna cerah yang menonjol di LED indoor/outdoor.',
    bgGradient: 'radial-gradient(circle at 25% 20%, #581c87 0%, #1e1b4b 50%, #09090b 100%)',
    primaryColor: '#9333ea',
    accentColor: '#f43f5e',
    surfaceBg: 'rgba(24, 24, 27, 0.75)',
    textColor: '#ffffff',
    mutedTextColor: '#fbcfe8',
    particleColor: '#fda4af',
  },
};

export const DEFAULT_SETTINGS: AppSettings = {
  branding: {
    eventTitle: 'Christmas Celebration 2026',
    eventSubtitle: 'Berbagi Sukacita & Kasih Natal Bersama',
    logoUrl: null,
    logoMode: 'default-emblem',
    logoSpinStyle: 'continuous-360',
    logoSpinSpeedSec: 8,
    logoDepthPx: 14,
    ctaTitle: 'Kirim Ucapan Natalmu ke Layar LED!',
    ctaSubtitle: 'Scan QR Code di samping, unggah foto terbaikmu, dan tulis ucapan spesial.',
    qrBadgeText: 'Scan untuk kirim ucapan',
    qrBaseUrl: '',
    footerNote: 'Merry Christmas & Happy New Year',
  },
  theme: {
    themeId: 'classic-red-gold',
    particleEffect: 'snow',
    particleIntensity: 'medium',
    customPrimaryColor: null,
    customAccentColor: null,
  },
  playback: {
    slideDurationSec: 12,
    transitionType: 'fade',
    loopMode: 'continuous-loop',
    interludeEveryN: 5,
    interludeDurationSec: 7,
    sortOrder: 'manual-priority',
    showProgressBar: true,
  },
  ledDisplay: {
    qrSizePx: 136,
    qrCorner: 'bottom-left',
    aspectRatio: 'fullscreen',
    safePaddingPx: 28,
    showHeaderBadge: true,
  },
  moderation: {
    maxNameLength: 40,
    maxMessageLength: 180,
    allowGuestTemplateSelect: true,
    enabledTemplates: [
      'classic-ornament',
      'polaroid-snow',
      'split-editorial',
      'glass-card',
      'winter-postcard',
      'spotlight-stage',
    ],
    defaultTemplateId: 'classic-ornament',
    profanityFilterEnabled: true,
    adminPin: '',
  },
};

const BLOCKED_WORDS = [
  'anjing',
  'bangsat',
  'bajingan',
  'kontol',
  'memek',
  'ngentot',
  'jancok',
  'goblok',
  'tolol',
  'babi',
  'fuck',
  'shit',
  'bitch',
  'asshole',
];

export function sanitizeText(input: string, useProfanityFilter: boolean): string {
  const trimmed = input.trim().replace(/\s+/g, ' ');
  if (!useProfanityFilter) return trimmed;
  let result = trimmed;
  for (const word of BLOCKED_WORDS) {
    const regex = new RegExp(`\\b${word}\\b`, 'gi');
    result = result.replace(regex, (m) => m[0] + '*'.repeat(Math.max(1, m.length - 1)));
  }
  return result;
}
