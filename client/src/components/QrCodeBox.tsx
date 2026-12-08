import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface QrCodeBoxProps {
  url: string;
  size?: number;
  label?: string;
  accentColor?: string;
  compact?: boolean;
  className?: string;
}

export function QrCodeBox({
  url,
  size = 140,
  label,
  accentColor = '#f5c451',
  compact = false,
  className = '',
}: QrCodeBoxProps) {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(url, {
      width: Math.max(240, size * 2),
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    })
      .then((res) => {
        if (active) setDataUrl(res);
      })
      .catch(() => {
        // ignore
      });
    return () => {
      active = false;
    };
  }, [url, size]);

  return (
    <div
      className={`inline-flex flex-col items-center rounded-2xl bg-white/95 text-stone-900 shadow-2xl backdrop-blur-md ${
        compact ? 'p-2.5' : 'p-4'
      } ${className}`}
      style={{
        border: `2px solid ${accentColor}`,
        boxShadow: `0 18px 40px -10px rgba(0,0,0,0.65), 0 0 24px -6px ${accentColor}55`,
      }}
    >
      {dataUrl ? (
        <img
          src={dataUrl}
          alt="Scan QR Code Ucapan Natal"
          style={{ width: size, height: size }}
          className="rounded-lg object-contain"
        />
      ) : (
        <div
          style={{ width: size, height: size }}
          className="animate-pulse rounded-lg bg-stone-200"
        />
      )}
      {label && (
        <span
          className={`mt-1.5 text-center font-bold tracking-tight text-stone-900 ${
            compact ? 'max-w-[140px] text-[11px] leading-tight' : 'max-w-[220px] text-sm leading-snug'
          }`}
        >
          {label}
        </span>
      )}
    </div>
  );
}
