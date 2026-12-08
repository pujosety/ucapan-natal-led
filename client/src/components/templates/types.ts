import type { ThemePreset } from '../../lib/themes';

export interface GreetingTemplateProps {
  name: string;
  message: string;
  photoUrl: string;
  eventTitle: string;
  theme: ThemePreset;
  compact?: boolean;
}
