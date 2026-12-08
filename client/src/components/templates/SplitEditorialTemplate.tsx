import { Quote } from 'lucide-react';
import type { GreetingTemplateProps } from './types';

export function SplitEditorialTemplate({
  name,
  message,
  photoUrl,
  eventTitle,
  theme,
  compact,
}: GreetingTemplateProps) {
  return (
    <div className="relative flex h-full w-full items-center justify-center px-6 py-6">
      <div
        className={`grid w-full max-w-6xl overflow-hidden rounded-[2rem] border shadow-2xl md:grid-cols-12 ${
          compact ? 'min-h-[200px]' : 'min-h-[420px] md:min-h-[500px]'
        }`}
        style={{
          background: theme.surfaceBg,
          borderColor: `${theme.accentColor}66`,
        }}
      >
        {/* Left / Top Editorial Message Block */}
        <div
          className={`flex flex-col justify-between md:col-span-7 ${
            compact ? 'p-4' : 'p-8 md:p-12'
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <span
              className="text-xs font-bold uppercase tracking-[0.25em]"
              style={{ color: theme.accentColor }}
            >
              {eventTitle}
            </span>
            <Quote className="h-7 w-7 opacity-40" style={{ color: theme.accentColor }} />
          </div>

          <p
            className={`my-4 font-bold leading-tight tracking-tight ${
              compact ? 'text-base' : 'text-3xl md:text-5xl'
            }`}
            style={{ color: theme.textColor }}
          >
            {message}
          </p>

          <div className="flex items-center gap-3 border-t pt-4" style={{ borderColor: `${theme.accentColor}33` }}>
            <div
              className="h-3 w-3 rounded-full"
              style={{ backgroundColor: theme.accentColor }}
            />
            <span
              className={`font-semibold ${compact ? 'text-sm' : 'text-xl md:text-2xl'}`}
              style={{ color: theme.mutedTextColor }}
            >
              {name}
            </span>
          </div>
        </div>

        {/* Right Full-Bleed Photo */}
        <div className="relative min-h-[160px] md:col-span-5">
          <img src={photoUrl} alt={name} className="h-full w-full object-cover" />
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background: `linear-gradient(to right, ${theme.surfaceBg} 0%, transparent 26%)`,
            }}
          />
        </div>
      </div>
    </div>
  );
}
