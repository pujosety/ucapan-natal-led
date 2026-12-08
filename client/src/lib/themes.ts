import { THEME_PRESETS, type ThemePreset } from '@shared/defaults';
import type { ThemeSettings } from '@shared/types';

export type { ThemePreset };

export function resolveTheme(themeSettings: ThemeSettings): ThemePreset {
  const base = THEME_PRESETS[themeSettings.themeId] ?? THEME_PRESETS['classic-red-gold'];
  return {
    ...base,
    primaryColor: themeSettings.customPrimaryColor || base.primaryColor,
    accentColor: themeSettings.customAccentColor || base.accentColor,
  };
}
