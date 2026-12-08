import { Sparkles } from 'lucide-react';
import type { GreetingTemplateProps } from './types';

export function GlassCardTemplate({
  name,
  message,
  photoUrl,
  eventTitle,
  theme,
  compact,
}: GreetingTemplateProps) {
  return (
    <div className="relative flex h-full w-full items-center justify-center px-6 py-8">
      <div
        className={`relative flex w-full max-w-4xl flex-col items-center rounded-[2.2rem] border border-white/25 bg-white/10 text-center shadow-[0_30px_80px_rgba(0,0,0,0.45)] backdrop-blur-xl ${
          compact ? 'p-4' : 'p-8 md:p-12'
        }`}
      >
        <div
          className={`mb-4 overflow-hidden rounded-3xl border-2 border-white/50 shadow-xl ${
            compact ? 'h-24 w-24' : 'h-48 w-48 md:h-56 md:w-56'
          }`}
        >
          <img src={photoUrl} alt={name} className="h-full w-full object-cover" />
        </div>

        <div
          className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/25 px-3.5 py-1 text-xs font-semibold uppercase tracking-widest"
          style={{ color: theme.accentColor }}
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>{eventTitle}</span>
        </div>

        <p
          className={`mt-2 max-w-3xl font-medium leading-snug ${
            compact ? 'text-sm' : 'text-2xl md:text-4xl'
          }`}
          style={{ color: theme.textColor }}
        >
          “{message}”
        </p>

        <div
          className={`mt-5 rounded-full px-5 py-1.5 font-bold shadow ${
            compact ? 'text-xs' : 'text-lg md:text-xl'
          }`}
          style={{ backgroundColor: theme.accentColor, color: '#0f172a' }}
        >
          {name}
        </div>
      </div>
    </div>
  );
}
