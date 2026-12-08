import type { TemplateId } from '@shared/types';
import type { ThemePreset } from '../lib/themes';
import { ClassicOrnamentTemplate } from './templates/ClassicOrnamentTemplate';
import { PolaroidSnowTemplate } from './templates/PolaroidSnowTemplate';
import { SplitEditorialTemplate } from './templates/SplitEditorialTemplate';
import { GlassCardTemplate } from './templates/GlassCardTemplate';
import { WinterPostcardTemplate } from './templates/WinterPostcardTemplate';
import { SpotlightStageTemplate } from './templates/SpotlightStageTemplate';

interface GreetingRendererProps {
  templateId: TemplateId;
  name: string;
  message: string;
  photoUrl: string;
  eventTitle: string;
  theme: ThemePreset;
  compact?: boolean;
}

export function GreetingRenderer({
  templateId,
  name,
  message,
  photoUrl,
  eventTitle,
  theme,
  compact = false,
}: GreetingRendererProps) {
  const props = { name, message, photoUrl, eventTitle, theme, compact };

  switch (templateId) {
    case 'polaroid-snow':
      return <PolaroidSnowTemplate {...props} />;
    case 'split-editorial':
      return <SplitEditorialTemplate {...props} />;
    case 'glass-card':
      return <GlassCardTemplate {...props} />;
    case 'winter-postcard':
      return <WinterPostcardTemplate {...props} />;
    case 'spotlight-stage':
      return <SpotlightStageTemplate {...props} />;
    case 'classic-ornament':
    default:
      return <ClassicOrnamentTemplate {...props} />;
  }
}
