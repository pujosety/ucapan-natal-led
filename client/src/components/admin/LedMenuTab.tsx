import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ExternalLink,
  Monitor,
  Pause,
  Play,
  RotateCw,
  Save,
  SkipBack,
  SkipForward,
  Sparkles,
  Tv,
} from 'lucide-react';
import type {
  AppSettings,
  Greeting,
  LedAspectRatio,
  LedRuntimeState,
  LoopMode,
  QrCorner,
  SortOrder,
  TransitionType,
} from '@shared/types';
import { api } from '../../lib/api';
import { resolveTheme } from '../../lib/themes';
import { GreetingRenderer } from '../GreetingRenderer';
import { SwivelLogo3D } from '../SwivelLogo3D';

interface LedMenuTabProps {
  settings: AppSettings;
  greetings: Greeting[];
  ledState: LedRuntimeState;
  onNotify: (msg: string) => void;
}

export function LedMenuTab({ settings, greetings, ledState, onNotify }: LedMenuTabProps) {
  const [draft, setDraft] = useState<AppSettings>(settings);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const currentGreeting = greetings.find((g) => g.id === ledState.currentGreetingId) ?? null;
  const theme = resolveTheme(settings.theme);

  const openLedWindow = () => {
    window.open('/led', 'led-christmas-display', 'noopener,noreferrer');
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.updateSettings({
        playback: draft.playback,
        ledDisplay: draft.ledDisplay,
      });
      onNotify('Pengaturan durasi & tampilan layar LED tersimpan!');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Launch & Live Control Deck */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Live Monitor Preview */}
        <div className="space-y-3 rounded-2xl border border-white/10 bg-stone-900/70 p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <Tv className="h-4 w-4 text-amber-400" />
              <span>Monitor Layar LED Besar</span>
              <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                {ledState.connectedDisplays} Layar Terhubung
              </span>
            </div>

            <button
              type="button"
              onClick={openLedWindow}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-extrabold text-stone-950 shadow hover:bg-amber-300"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Buka Layar LED (/led)
            </button>
          </div>

          {/* Mini Stage Preview */}
          <div
            className="relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-2xl border border-white/15"
            style={{ background: theme.bgGradient }}
          >
            {ledState.currentMode === 'greeting' && currentGreeting ? (
              <div className="h-full w-full overflow-hidden">
                <GreetingRenderer
                  templateId={currentGreeting.templateId}
                  name={currentGreeting.name}
                  message={currentGreeting.message}
                  photoUrl={currentGreeting.photoUrl}
                  eventTitle={settings.branding.eventTitle}
                  theme={theme}
                  compact
                />
              </div>
            ) : (
              <div className="flex items-center gap-6 px-6">
                <SwivelLogo3D
                  branding={settings.branding}
                  accentColor={theme.accentColor}
                  sizePx={115}
                />
                <div className="max-w-xs">
                  <div className="text-[10px] font-bold uppercase tracking-widest text-amber-300">
                    {ledState.emergencyHidden
                      ? 'Emergency Hidden'
                      : ledState.currentMode === 'interlude'
                      ? 'Bumper 3D Logo'
                      : 'Idle 3D Swivel + QR'}
                  </div>
                  <div className="mt-1 font-display text-lg font-bold text-white">
                    {settings.branding.ctaTitle}
                  </div>
                </div>
              </div>
            )}

            <div className="absolute right-3 top-3 rounded-full bg-black/60 px-3 py-1 text-[11px] font-bold text-white backdrop-blur">
              {ledState.isPaused
                ? 'PAUSED'
                : ledState.currentMode === 'idle'
                ? 'MODE IDLE'
                : `Sisa ${ledState.remainingSec}s`}
            </div>
          </div>

          {/* Live Operator Controls */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => api.sendLedCommand({ type: 'PREV' })}
              className="inline-flex items-center gap-1 rounded-xl bg-white/10 px-3 py-2 text-xs font-bold text-white hover:bg-white/20"
            >
              <SkipBack className="h-3.5 w-3.5" /> Sebelumnya
            </button>

            <button
              type="button"
              onClick={() =>
                api.sendLedCommand({ type: ledState.isPaused ? 'RESUME' : 'PAUSE' })
              }
              className="inline-flex items-center gap-1 rounded-xl bg-white/10 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/20"
            >
              {ledState.isPaused ? (
                <>
                  <Play className="h-3.5 w-3.5 text-emerald-400" /> Lanjutkan
                </>
              ) : (
                <>
                  <Pause className="h-3.5 w-3.5 text-amber-400" /> Jeda
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => api.sendLedCommand({ type: 'NEXT' })}
              className="inline-flex items-center gap-1 rounded-xl bg-white/10 px-3 py-2 text-xs font-bold text-white hover:bg-white/20"
            >
              Berikutnya <SkipForward className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() =>
                api.sendLedCommand({
                  type: ledState.forceIdle ? 'RESUME_ROTATION' : 'FORCE_IDLE',
                })
              }
              className={`inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-bold ${
                ledState.forceIdle
                  ? 'bg-emerald-500 text-stone-950'
                  : 'bg-sky-500/20 text-sky-300 hover:bg-sky-500/30'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              {ledState.forceIdle ? 'Kembali ke Ucapan' : 'Tampilkan Logo 3D Idle'}
            </button>

            <button
              type="button"
              onClick={() =>
                api.sendLedCommand({
                  type: ledState.emergencyHidden ? 'EMERGENCY_CLEAR' : 'EMERGENCY_HIDE',
                })
              }
              className={`inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-bold ${
                ledState.emergencyHidden
                  ? 'bg-emerald-500 text-stone-950'
                  : 'bg-rose-500/20 text-rose-300 hover:bg-rose-500/30'
              }`}
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              {ledState.emergencyHidden ? 'Pulihkan Tayangan' : 'Emergency Hide'}
            </button>

            <button
              type="button"
              onClick={() => api.sendLedCommand({ type: 'RELOAD_DISPLAY' })}
              className="inline-flex items-center gap-1 rounded-xl bg-white/5 px-3 py-2 text-xs font-semibold text-white/75 hover:bg-white/15"
              title="Refresh halaman LED jarak jauh"
            >
              <RotateCw className="h-3.5 w-3.5" /> Reload LED
            </button>
          </div>
        </div>

        {/* Playback & LED Screen Config */}
        <div className="space-y-4 rounded-2xl border border-white/10 bg-stone-900/70 p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <Monitor className="h-4 w-4 text-amber-400" />
              <span>Konfigurasi Timing & Layar LED</span>
            </div>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-extrabold text-stone-950 hover:bg-amber-300 disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? '...' : 'Simpan'}
            </button>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <div className="mb-1 flex justify-between text-white/80">
                <span>Durasi Tampil per Ucapan</span>
                <span className="font-bold text-amber-300">{draft.playback.slideDurationSec} detik</span>
              </div>
              <input
                type="range"
                min={4}
                max={60}
                value={draft.playback.slideDurationSec}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    playback: { ...draft.playback, slideDurationSec: Number(e.target.value) },
                  })
                }
                className="w-full accent-amber-400"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-white/70">Animasi Transisi</label>
                <select
                  value={draft.playback.transitionType}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      playback: {
                        ...draft.playback,
                        transitionType: e.target.value as TransitionType,
                      },
                    })
                  }
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white"
                >
                  <option value="fade">Fade Smooth</option>
                  <option value="slide">Slide Horizontal</option>
                  <option value="zoom">Zoom Sinematik</option>
                  <option value="flip">3D Flip</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-white/70">Urutan Tayang</label>
                <select
                  value={draft.playback.sortOrder}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      playback: { ...draft.playback, sortOrder: e.target.value as SortOrder },
                    })
                  }
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white"
                >
                  <option value="manual-priority">Prioritas Manual / Pin</option>
                  <option value="newest-first">Terbaru Dulu</option>
                  <option value="fifo">Masuk Pertama (FIFO)</option>
                  <option value="shuffle">Acak (Shuffle)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-white/70">Mode Rotasi Antrean</label>
              <select
                value={draft.playback.loopMode}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    playback: { ...draft.playback, loopMode: e.target.value as LoopMode },
                  })
                }
                className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white"
              >
                <option value="continuous-loop">Loop Terus-Menerus</option>
                <option value="play-once-then-idle">Putar 1x lalu Kembali ke Logo 3D Idle</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-white/70">Bumper Logo 3D Tiap N Ucapan</label>
                <input
                  type="number"
                  min={0}
                  max={30}
                  value={draft.playback.interludeEveryN}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      playback: { ...draft.playback, interludeEveryN: Number(e.target.value) },
                    })
                  }
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-white/70">Durasi Bumper (detik)</label>
                <input
                  type="number"
                  min={3}
                  max={30}
                  value={draft.playback.interludeDurationSec}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      playback: {
                        ...draft.playback,
                        interludeDurationSec: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 border-t border-white/10 pt-3">
              <div>
                <label className="mb-1 block text-white/70">Rasio Layar LED</label>
                <select
                  value={draft.ledDisplay.aspectRatio}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      ledDisplay: {
                        ...draft.ledDisplay,
                        aspectRatio: e.target.value as LedAspectRatio,
                      },
                    })
                  }
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white"
                >
                  <option value="fullscreen">Penuhi Layar (Fullscreen)</option>
                  <option value="16:9">16:9 (Full HD / 4K)</option>
                  <option value="16:10">16:10</option>
                  <option value="21:9">21:9 (Ultrawide)</option>
                  <option value="32:9">32:9 (Superwide LED)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-white/70">Posisi QR Permanen</label>
                <select
                  value={draft.ledDisplay.qrCorner}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      ledDisplay: { ...draft.ledDisplay, qrCorner: e.target.value as QrCorner },
                    })
                  }
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white"
                >
                  <option value="bottom-left">Pojok Kiri Bawah (Default)</option>
                  <option value="bottom-right">Pojok Kanan Bawah</option>
                  <option value="top-left">Pojok Kiri Atas</option>
                  <option value="top-right">Pojok Kanan Atas</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="mb-1 flex justify-between text-white/70">
                  <span>Ukuran QR Pojok</span>
                  <span>{draft.ledDisplay.qrSizePx}px</span>
                </div>
                <input
                  type="range"
                  min={80}
                  max={220}
                  value={draft.ledDisplay.qrSizePx}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      ledDisplay: { ...draft.ledDisplay, qrSizePx: Number(e.target.value) },
                    })
                  }
                  className="w-full accent-amber-400"
                />
              </div>
              <div>
                <div className="mb-1 flex justify-between text-white/70">
                  <span>Safe Margin Tepi</span>
                  <span>{draft.ledDisplay.safePaddingPx}px</span>
                </div>
                <input
                  type="range"
                  min={8}
                  max={72}
                  value={draft.ledDisplay.safePaddingPx}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      ledDisplay: { ...draft.ledDisplay, safePaddingPx: Number(e.target.value) },
                    })
                  }
                  className="w-full accent-amber-400"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-4 pt-1">
              <label className="inline-flex cursor-pointer items-center gap-2 text-white/85">
                <input
                  type="checkbox"
                  checked={draft.playback.showProgressBar}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      playback: { ...draft.playback, showProgressBar: e.target.checked },
                    })
                  }
                  className="h-4 w-4 accent-amber-400"
                />
                Tampilkan Progress Bar
              </label>

              <label className="inline-flex cursor-pointer items-center gap-2 text-white/85">
                <input
                  type="checkbox"
                  checked={draft.ledDisplay.showHeaderBadge}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      ledDisplay: { ...draft.ledDisplay, showHeaderBadge: e.target.checked },
                    })
                  }
                  className="h-4 w-4 accent-amber-400"
                />
                Tampilkan Header Acara
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
