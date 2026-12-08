import { Sparkles } from 'lucide-react';
import type { GreetingTemplateProps } from './types';

export function ClassicOrnamentTemplate({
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
        className={`relative flex w-full max-w-5xl flex-col items-center gap-6 rounded-[2rem] border-2 shadow-2xl backdrop-blur-md md:flex-row ${
          compact ? 'gap-4 p-4' : 'gap-10 p-8 md:p-12'
        }`}
        style={{
          background: theme.surfaceBg,
          borderColor: `${theme.accentColor}99`,
          boxShadow: `0 25px 60px rgba(0,0,0,0.55), inset 0 0 40px ${theme.accentColor}22`,
        }}
      >
        {/* Corner Golden Filigree Accents */}
        <div
          className="pointer-events-none absolute inset-3 rounded-[1.5rem] border"
          style={{ borderColor: `${theme.accentColor}44` }}
        />

        {/* Circular Ornament Photo */}
        <div className="relative shrink-0">
          <div
            className="absolute -top-5 left-1/2 -translate-x-1/2 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-widest shadow"
            style={{ backgroundColor: theme.accentColor, color: '#1c1917' }}
          >
            Merry Christmas
          </div>
          <div
            className={`overflow-hidden rounded-full border-4 shadow-2xl ${
              compact ? 'h-28 w-28' : 'h-56 w-56 md:h-72 md:w-72'
            }`}
            style={{
              borderColor: theme.accentColor,
              boxShadow: `0 0 36px ${theme.accentColor}44`,
            }}
          >
            <img src={photoUrl} alt={name} className="h-full w-full object-cover" />
          </div>
        </div>

        {/* Message Column */}
        <div className="relative z-10 flex flex-1 flex-col text-center md:text-left">
          <div
            className="mb-2 inline-flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] md:justify-start"
            style={{ color: theme.accentColor }}
          >
            <Sparkles className="h-4 w-4" />
            <span>{eventTitle}</span>
          </div>

          <blockquote
            className={`font-display font-semibold leading-snug ${
              compact ? 'text-base' : 'text-2xl md:text-4xl lg:text-[2.65rem]'
            }`}
            style={{ color: theme.textColor }}
          >
            “{message}”
          </blockquote>

          <div className="mt-5 flex items-center justify-center gap-3 md:justify-start">
            <span className="h-[2px] w-10 rounded-full" style={{ backgroundColor: theme.accentColor }} />
            <span
              className={`font-bold tracking-wide ${compact ? 'text-sm' : 'text-xl md:text-2xl'}`}
              style={{ color: theme.mutedTextColor }}
            >
              {name}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
