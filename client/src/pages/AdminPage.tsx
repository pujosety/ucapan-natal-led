import { useMemo, useState } from 'react';
import { ExternalLink, Lock, Palette, Radio, ShieldCheck, Smartphone, Tv } from 'lucide-react';
import { api } from '../lib/api';
import { useRealtimeState } from '../lib/ws';
import { ModerationTab } from '../components/admin/ModerationTab';
import { BrandingThemeTab } from '../components/admin/BrandingThemeTab';
import { LedMenuTab } from '../components/admin/LedMenuTab';

type AdminTab = 'moderation' | 'branding' | 'led';

export function AdminPage() {
  const { greetings, settings, ledState, connected, loaded } = useRealtimeState('admin');
  const [activeTab, setActiveTab] = useState<AdminTab>('moderation');
  const [toast, setToast] = useState<string | null>(null);

  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [unlocked, setUnlocked] = useState(() => sessionStorage.getItem('admin_unlocked') === '1');

  const pendingCount = useMemo(
    () => greetings.filter((g) => g.status === 'pending').length,
    [greetings]
  );

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3200);
  };

  const requiresPin = loaded && Boolean(settings.moderation.adminPin) && !unlocked;

  const handleVerifyPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError('');
    try {
      await api.verifyAdminPin(pinInput);
      sessionStorage.setItem('admin_unlocked', '1');
      setUnlocked(true);
    } catch (err) {
      setPinError(err instanceof Error ? err.message : 'PIN salah.');
    }
  };

  if (requiresPin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-950 px-4">
        <form
          onSubmit={handleVerifyPin}
          className="w-full max-w-sm space-y-4 rounded-3xl border border-white/15 bg-stone-900 p-6 text-center shadow-2xl"
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-400/20 text-amber-300">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="font-display text-xl font-bold text-white">Panel Admin Terkunci</h1>
          <p className="text-xs text-white/65">Masukkan PIN Admin untuk mengelola ucapan dan layar LED.</p>
          <input
            type="password"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            placeholder="PIN Admin"
            className="w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-center text-sm tracking-widest text-white focus:border-amber-400 focus:outline-none"
          />
          {pinError && <p className="text-xs font-semibold text-rose-400">{pinError}</p>}
          <button
            type="submit"
            className="w-full rounded-xl bg-amber-400 py-3 text-sm font-extrabold text-stone-950 hover:bg-amber-300"
          >
            Buka Panel Admin
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-950 text-white">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-stone-950/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-red-700 to-amber-500 text-lg shadow">
              🎄
            </div>
            <div>
              <h1 className="font-display text-lg font-bold leading-tight text-white">
                Admin Control — {settings.branding.eventTitle}
              </h1>
              <div className="flex items-center gap-2 text-[11px] text-white/60">
                <span
                  className={`inline-flex items-center gap-1 font-semibold ${
                    connected ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  <Radio className="h-3 w-3" />
                  {connected ? 'Real-Time Sync Aktif' : 'Menghubungkan...'}
                </span>
                <span>•</span>
                <span>{ledState.connectedDisplays} Layar LED Online</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/submit"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/10"
            >
              <Smartphone className="h-3.5 w-3.5 text-amber-300" />
              Form Pengunjung
            </a>
            <a
              href="/led"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-extrabold text-stone-950 shadow hover:bg-amber-300"
            >
              <Tv className="h-3.5 w-3.5" />
              Buka Layar LED
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 pb-2 sm:px-6">
          <button
            type="button"
            onClick={() => setActiveTab('moderation')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === 'moderation'
                ? 'bg-white/15 text-amber-300'
                : 'text-white/65 hover:bg-white/5 hover:text-white'
            }`}
          >
            <ShieldCheck className="h-4 w-4" />
            Moderasi & Jadwal
            {pendingCount > 0 && (
              <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-extrabold text-stone-950">
                {pendingCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('branding')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === 'branding'
                ? 'bg-white/15 text-amber-300'
                : 'text-white/65 hover:bg-white/5 hover:text-white'
            }`}
          >
            <Palette className="h-4 w-4" />
            Tema, Branding & Logo 3D
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('led')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === 'led'
                ? 'bg-white/15 text-amber-300'
                : 'text-white/65 hover:bg-white/5 hover:text-white'
            }`}
          >
            <Tv className="h-4 w-4" />
            Menu Layar LED & Timing
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {activeTab === 'moderation' && (
          <ModerationTab
            greetings={greetings}
            defaultDurationSec={settings.playback.slideDurationSec}
            onNotify={notify}
          />
        )}
        {activeTab === 'branding' && (
          <BrandingThemeTab settings={settings} onNotify={notify} />
        )}
        {activeTab === 'led' && (
          <LedMenuTab
            settings={settings}
            greetings={greetings}
            ledState={ledState}
            onNotify={notify}
          />
        )}
      </main>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-2xl border border-amber-400/40 bg-stone-900/95 px-4 py-3 text-xs font-semibold text-amber-200 shadow-2xl backdrop-blur">
          {toast}
        </div>
      )}
    </div>
  );
}
