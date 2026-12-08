import type { GreetingTemplateProps } from './types';

export function SpotlightStageTemplate({
  name,
  message,
  photoUrl,
  eventTitle,
  theme,
  compact,
}: GreetingTemplateProps) {
  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center px-6 py-6 text-center">
      {/* Stage Halo Glow */}
      <div
        className="pointer-events-none absolute top-1/3 h-72 w-72 -translate-y-1/2 rounded-full opacity-35 blur-3xl"
        style={{ background: theme.accentColor }}
      />

      {/* Spotlight Photo */}
      <div
        className={`relative z-10 overflow-hidden rounded-[2rem] border-4 shadow-[0_30px_70px_rgba(0,0,0,0.75)] ${
          compact ? 'h-28 w-28' : 'h-60 w-60 md:h-72 md:w-72'
        }`}
        style={{ borderColor: theme.accentColor }}
      >
        <img src={photoUrl} alt={name} className="h-full w-full object-cover" />
      </div>

      {/* Lower Cinematic Ribbon */}
      <div
        className={`relative z-10 -mt-5 w-full max-w-4xl rounded-3xl border shadow-2xl backdrop-blur-lg ${
          compact ? 'px-4 py-3 pt-6' : 'px-8 py-6 pt-9 md:px-12'
        }`}
        style={{
          background: theme.surfaceBg,
          borderColor: `${theme.accentColor}88`,
        }}
      >
        <div
          className="mb-1.5 text-xs font-bold uppercase tracking-[0.25em]"
          style={{ color: theme.accentColor }}
        >
          {name} • {eventTitle}
        </div>
        <p
          className={`font-display font-semibold leading-snug ${
            compact ? 'text-sm' : 'text-2xl md:text-4xl'
          }`}
          style={{ color: theme.textColor }}
        >
          “{message}”
        </p>
      </div>
    </div>
  );
}
