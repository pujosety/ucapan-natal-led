import { Gift } from 'lucide-react';
import type { GreetingTemplateProps } from './types';

export function WinterPostcardTemplate({
  name,
  message,
  photoUrl,
  eventTitle,
  theme,
  compact,
}: GreetingTemplateProps) {
  return (
    <div className="relative flex h-full w-full items-center justify-center px-6 py-8">
      {/* Festive Striped Postcard Frame */}
      <div
        className="w-full max-w-5xl rounded-3xl p-2 shadow-2xl"
        style={{
          background: `repeating-linear-gradient(45deg, ${theme.primaryColor}, ${theme.primaryColor} 16px, ${theme.accentColor} 16px, ${theme.accentColor} 32px, #ffffff 32px, #ffffff 48px)`,
        }}
      >
        <div
          className={`flex flex-col items-center rounded-[1.25rem] bg-stone-950/95 md:flex-row ${
            compact ? 'gap-4 p-4' : 'gap-8 p-7 md:p-10'
          }`}
        >
          {/* Photo */}
          <div
            className={`shrink-0 overflow-hidden rounded-2xl border-4 border-white/80 shadow-xl ${
              compact ? 'h-28 w-28' : 'h-56 w-56 md:h-72 md:w-72'
            }`}
          >
            <img src={photoUrl} alt={name} className="h-full w-full object-cover" />
          </div>

          {/* Postcard Content */}
          <div className="relative flex flex-1 flex-col">
            {/* Stamp Badge */}
            <div className="mb-3 flex items-center justify-between gap-4">
              <span
                className="text-xs font-extrabold uppercase tracking-[0.22em]"
                style={{ color: theme.accentColor }}
              >
                Christmas Postcard • {eventTitle}
              </span>
              <div
                className="hidden items-center gap-1.5 rounded-lg border-2 border-dashed px-3 py-1.5 text-xs font-bold uppercase sm:inline-flex"
                style={{ borderColor: theme.accentColor, color: theme.accentColor }}
              >
                <Gift className="h-4 w-4" />
                <span>Season’s Greetings</span>
              </div>
            </div>

            <p
              className={`font-display leading-snug ${
                compact ? 'text-base' : 'text-2xl md:text-4xl'
              }`}
              style={{ color: theme.textColor }}
            >
              {message}
            </p>

            <div className="mt-5 flex items-center justify-between border-t border-white/15 pt-4">
              <span className="text-xs uppercase tracking-widest text-white/60">Salam Hangat</span>
              <span
                className={`font-bold ${compact ? 'text-sm' : 'text-xl md:text-2xl'}`}
                style={{ color: theme.accentColor }}
              >
                {name}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
