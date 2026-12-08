import type { GreetingTemplateProps } from './types';

export function PolaroidSnowTemplate({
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
        className={`flex w-full max-w-5xl flex-col items-center md:flex-row ${
          compact ? 'gap-5' : 'gap-10 md:gap-14'
        }`}
      >
        {/* Tilted Polaroid Photo Card */}
        <div
          className={`shrink-0 -rotate-2 rounded-xl bg-stone-50 text-stone-900 shadow-[0_28px_60px_rgba(0,0,0,0.6)] transition-transform ${
            compact ? 'w-36 p-2 pb-5' : 'w-64 p-3.5 pb-10 md:w-80'
          }`}
        >
          <div className="aspect-square w-full overflow-hidden rounded-md bg-stone-200">
            <img src={photoUrl} alt={name} className="h-full w-full object-cover" />
          </div>
          <p
            className={`mt-2 text-center font-hand font-bold text-stone-800 ${
              compact ? 'text-sm' : 'text-2xl md:text-3xl'
            }`}
          >
            {name}
          </p>
        </div>

        {/* Warm Handwritten Card */}
        <div
          className={`flex-1 rounded-3xl border backdrop-blur-md ${
            compact ? 'p-4' : 'p-7 md:p-10'
          }`}
          style={{
            background: theme.surfaceBg,
            borderColor: `${theme.accentColor}55`,
          }}
        >
          <div
            className="mb-3 inline-block rounded-full px-3.5 py-1 text-xs font-bold uppercase tracking-widest"
            style={{ backgroundColor: `${theme.accentColor}25`, color: theme.accentColor }}
          >
            {eventTitle}
          </div>
          <p
            className={`font-display leading-relaxed ${
              compact ? 'text-base' : 'text-2xl md:text-4xl'
            }`}
            style={{ color: theme.textColor }}
          >
            {message}
          </p>
          <div
            className={`mt-5 font-hand font-bold ${compact ? 'text-base' : 'text-2xl md:text-3xl'}`}
            style={{ color: theme.accentColor }}
          >
            — Dari {name} ✨
          </div>
        </div>
      </div>
    </div>
  );
}
