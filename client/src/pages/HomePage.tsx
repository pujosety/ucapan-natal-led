import { Link } from 'react-router-dom';
import { ShieldCheck, Smartphone, Sparkles, Tv } from 'lucide-react';
import { useRealtimeState } from '../lib/ws';
import { resolveTheme } from '../lib/themes';
import { SwivelLogo3D } from '../components/SwivelLogo3D';
import { ParticleLayer } from '../components/ParticleLayer';

export function HomePage() {
  const { settings } = useRealtimeState('guest');
  const theme = resolveTheme(settings.theme);

  return (
    <div
      className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-6 py-12"
      style={{ background: theme.bgGradient }}
    >
      <ParticleLayer effect="snow" intensity="low" color={theme.particleColor} />

      <div className="relative z-10 flex w-full max-w-4xl flex-col items-center text-center">
        <SwivelLogo3D branding={settings.branding} accentColor={theme.accentColor} sizePx={160} />

        <div
          className="mt-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/30 px-4 py-1 text-xs font-bold uppercase tracking-widest"
          style={{ color: theme.accentColor }}
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>{settings.branding.eventTitle}</span>
        </div>

        <h1 className="mt-3 font-display text-3xl font-bold text-white sm:text-5xl">
          Aplikasi Ucapan Natal Layar LED
        </h1>
        <p className="mt-2 max-w-xl text-sm text-white/75 sm:text-base">
          Pilih mode tampilan di bawah ini untuk memulai layar videotron LED, panel moderasi panitia, atau formulir pengunjung.
        </p>

        <div className="mt-8 grid w-full gap-4 sm:grid-cols-3">
          <Link
            to="/led"
            className="group flex flex-col items-center rounded-3xl border border-amber-400/40 bg-black/45 p-6 text-center shadow-xl backdrop-blur-xl transition hover:-translate-y-1 hover:border-amber-400"
          >
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-400 text-stone-950 shadow">
              <Tv className="h-7 w-7" />
            </div>
            <h2 className="text-lg font-bold text-white">Tampilan Layar LED</h2>
            <p className="mt-1 text-xs text-white/70">
              Mode layar penuh dengan Logo 3D Swivel, QR Code pojok kiri bawah, dan rotasi ucapan.
            </p>
          </Link>

          <Link
            to="/admin"
            className="group flex flex-col items-center rounded-3xl border border-white/15 bg-black/45 p-6 text-center shadow-xl backdrop-blur-xl transition hover:-translate-y-1 hover:border-emerald-400"
          >
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-400 text-stone-950 shadow">
              <ShieldCheck className="h-7 w-7" />
            </div>
            <h2 className="text-lg font-bold text-white">Panel Admin & Moderasi</h2>
            <p className="mt-1 text-xs text-white/70">
              Setujui ucapan, atur jadwal, tema, logo 3D, durasi tayang, dan kontrol live LED.
            </p>
          </Link>

          <Link
            to="/submit"
            className="group flex flex-col items-center rounded-3xl border border-white/15 bg-black/45 p-6 text-center shadow-xl backdrop-blur-xl transition hover:-translate-y-1 hover:border-sky-400"
          >
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-400 text-stone-950 shadow">
              <Smartphone className="h-7 w-7" />
            </div>
            <h2 className="text-lg font-bold text-white">Halaman Pengunjung</h2>
            <p className="mt-1 text-xs text-white/70">
              Form mobile yang terbuka saat pengunjung memindai QR Code untuk mengirim foto & ucapan.
            </p>
          </Link>
        </div>
      </div>
    </div>
  );
}
