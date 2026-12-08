import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Maximize2, Minimize2, Pause, Play, Radio, Settings2, SkipForward, Sparkles } from 'lucide-react';
import type { Greeting, LedCommand, SortOrder } from '@shared/types';
import { api } from '../lib/api';
import { useRealtimeState } from '../lib/ws';
import { resolveTheme } from '../lib/themes';
import { ParticleLayer } from '../components/ParticleLayer';
import { SwivelLogo3D } from '../components/SwivelLogo3D';
import { QrCodeBox } from '../components/QrCodeBox';
import { GreetingRenderer } from '../components/GreetingRenderer';

function isGreetingActiveAt(g: Greeting, nowMs: number): boolean {
  if (g.status !== 'approved') return false;
  if (g.scheduleStart) {
    const s = new Date(g.scheduleStart).getTime();
    if (!Number.isNaN(s) && nowMs < s) return false;
  }
  if (g.scheduleEnd) {
    const e = new Date(g.scheduleEnd).getTime();
    if (!Number.isNaN(e) && nowMs > e) return false;
  }
  return true;
}

function sortQueue(list: Greeting[], sortOrder: SortOrder): Greeting[] {
  const copy = [...list];
  if (sortOrder === 'shuffle') {
    const pinned = copy.filter((g) => g.isPinned).sort((a, b) => a.priority - b.priority);
    const rest = copy.filter((g) => !g.isPinned);
    // Deterministic-enough shuffle per queue size; keep order stable unless queue changes
    return [...pinned, ...rest.sort((a, b) => a.id.localeCompare(b.id))];
  }
  return copy.sort((a, b) => {
    if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
    if (sortOrder === 'newest-first') {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
    if (sortOrder === 'fifo') {
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    }
    if (a.priority !== b.priority) return a.priority - b.priority;
    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  });
}

export function LedDisplayPage() {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [currentIdx, setCurrentIdx] = useState(0);
  const [inInterlude, setInInterlude] = useState(false);
  const [idleAfterCycle, setIdleAfterCycle] = useState(false);
  const [slidesSinceInterlude, setSlidesSinceInterlude] = useState(0);
  const [remainingSec, setRemainingSec] = useState(12);
  const [slideTotalSec, setSlideTotalSec] = useState(12);
  const [pushedGreetingId, setPushedGreetingId] = useState<string | null>(null);
  const [slideKey, setSlideKey] = useState(0);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showHud, setShowHud] = useState(false);
  const [detectedHostUrl, setDetectedHostUrl] = useState(() => `${window.location.origin}/submit`);
  const hudTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastCountedIdRef = useRef<string | null>(null);

  const queueRef = useRef<Greeting[]>([]);

  const handleCommand = useCallback((cmd: LedCommand) => {
    if (cmd.type === 'RELOAD_DISPLAY') {
      window.location.reload();
      return;
    }
    if (cmd.type === 'PUSH_NOW') {
      setPushedGreetingId(cmd.greetingId);
      setInInterlude(false);
      setIdleAfterCycle(false);
      setSlideKey((k) => k + 1);
      return;
    }
    if (cmd.type === 'NEXT') {
      const q = queueRef.current;
      if (q.length > 0) {
        setInInterlude(false);
        setIdleAfterCycle(false);
        setPushedGreetingId(null);
        setCurrentIdx((idx) => (idx + 1) % q.length);
        setSlideKey((k) => k + 1);
      }
      return;
    }
    if (cmd.type === 'PREV') {
      const q = queueRef.current;
      if (q.length > 0) {
        setInInterlude(false);
        setIdleAfterCycle(false);
        setPushedGreetingId(null);
        setCurrentIdx((idx) => (idx - 1 + q.length) % q.length);
        setSlideKey((k) => k + 1);
      }
      return;
    }
    if (cmd.type === 'RESUME_ROTATION' || cmd.type === 'EMERGENCY_CLEAR') {
      setIdleAfterCycle(false);
    }
  }, []);

  const { greetings, settings, ledState, connected, reportLedTelemetry } = useRealtimeState(
    'led',
    handleCommand
  );

  // Detect LAN IP when running on localhost so QR code works on phones over Wi-Fi
  useEffect(() => {
    api
      .getNetworkInfo()
      .then(({ port, lanIps }) => {
        const isLocalhost = ['localhost', '127.0.0.1'].includes(window.location.hostname);
        if (isLocalhost && lanIps.length > 0) {
          setDetectedHostUrl(`http://${lanIps[0]}:${port}/submit`);
        } else {
          setDetectedHostUrl(`${window.location.origin}/submit`);
        }
      })
      .catch(() => {
        setDetectedHostUrl(`${window.location.origin}/submit`);
      });
  }, []);

  const qrUrl = useMemo(() => {
    const custom = settings.branding.qrBaseUrl.trim();
    if (!custom) return detectedHostUrl;
    const normalized = custom.replace(/\/+$/, '');
    return normalized.endsWith('/submit') ? normalized : `${normalized}/submit`;
  }, [settings.branding.qrBaseUrl, detectedHostUrl]);

  const activeQueue = useMemo(() => {
    const valid = greetings.filter((g) => isGreetingActiveAt(g, nowMs));
    return sortQueue(valid, settings.playback.sortOrder);
  }, [greetings, nowMs, settings.playback.sortOrder]);

  queueRef.current = activeQueue;

  // Reset idleAfterCycle automatically when new greetings become available
  const prevQueueLenRef = useRef(0);
  useEffect(() => {
    if (activeQueue.length > prevQueueLenRef.current) {
      setIdleAfterCycle(false);
    }
    prevQueueLenRef.current = activeQueue.length;
  }, [activeQueue.length]);

  const activeGreeting: Greeting | null = useMemo(() => {
    if (activeQueue.length === 0) return null;
    if (pushedGreetingId) {
      const found = activeQueue.find((g) => g.id === pushedGreetingId);
      if (found) return found;
    }
    return activeQueue[currentIdx % activeQueue.length] ?? null;
  }, [activeQueue, currentIdx, pushedGreetingId]);

  const displayMode: 'idle' | 'greeting' | 'interlude' = useMemo(() => {
    if (ledState.emergencyHidden || ledState.forceIdle || activeQueue.length === 0 || idleAfterCycle) {
      return 'idle';
    }
    if (inInterlude) return 'interlude';
    return 'greeting';
  }, [ledState.emergencyHidden, ledState.forceIdle, activeQueue.length, idleAfterCycle, inInterlude]);

  // Reset slide duration whenever active slide or mode changes
  useEffect(() => {
    if (displayMode === 'interlude') {
      const d = Math.max(3, settings.playback.interludeDurationSec || 7);
      setSlideTotalSec(d);
      setRemainingSec(d);
    } else if (displayMode === 'greeting' && activeGreeting) {
      const d = Math.max(3, activeGreeting.durationOverrideSec ?? settings.playback.slideDurationSec);
      setSlideTotalSec(d);
      setRemainingSec(d);
      if (lastCountedIdRef.current !== activeGreeting.id) {
        lastCountedIdRef.current = activeGreeting.id;
        api.incrementPlayCount(activeGreeting.id).catch(() => {});
      }
    } else {
      lastCountedIdRef.current = null;
      setSlideTotalSec(0);
      setRemainingSec(0);
    }
  }, [
    displayMode,
    activeGreeting?.id,
    slideKey,
    settings.playback.slideDurationSec,
    settings.playback.interludeDurationSec,
  ]);

  // Main 1-second playback clock
  useEffect(() => {
    const timer = setInterval(() => {
      setNowMs(Date.now());
      if (ledState.isPaused || displayMode === 'idle') return;

      setRemainingSec((prev) => {
        if (prev > 1) return prev - 1;

        // Time to advance!
        if (displayMode === 'interlude') {
          setInInterlude(false);
          setSlidesSinceInterlude(0);
          setCurrentIdx((idx) => (activeQueue.length > 0 ? (idx + 1) % activeQueue.length : 0));
          setSlideKey((k) => k + 1);
          return 0;
        }

        // Just finished a greeting
        setPushedGreetingId(null);
        const nextCount = slidesSinceInterlude + 1;
        const interludeEvery = settings.playback.interludeEveryN;

        if (interludeEvery > 0 && nextCount >= interludeEvery && activeQueue.length > 0) {
          setInInterlude(true);
          setSlidesSinceInterlude(0);
          setSlideKey((k) => k + 1);
          return 0;
        }

        setSlidesSinceInterlude(nextCount);
        const nextIdx = currentIdx + 1;
        if (settings.playback.loopMode === 'play-once-then-idle' && nextIdx >= activeQueue.length) {
          setIdleAfterCycle(true);
          setCurrentIdx(0);
        } else {
          setCurrentIdx(activeQueue.length > 0 ? nextIdx % activeQueue.length : 0);
        }
        setSlideKey((k) => k + 1);
        return 0;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [
    ledState.isPaused,
    displayMode,
    slidesSinceInterlude,
    settings.playback.interludeEveryN,
    settings.playback.loopMode,
    activeQueue.length,
    currentIdx,
  ]);

  // Report live telemetry to Admin Monitor
  useEffect(() => {
    reportLedTelemetry(
      displayMode === 'greeting' && activeGreeting ? activeGreeting.id : null,
      displayMode,
      remainingSec
    );
  }, [displayMode, activeGreeting?.id, remainingSec]);

  // Track Fullscreen state & auto-hide cursor/HUD
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const revealHud = () => {
    setShowHud(true);
    if (hudTimerRef.current) clearTimeout(hudTimerRef.current);
    hudTimerRef.current = setTimeout(() => setShowHud(false), 2600);
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const theme = resolveTheme(settings.theme);

  const transitionClass =
    settings.playback.transitionType === 'slide'
      ? 'animate-led-slide'
      : settings.playback.transitionType === 'zoom'
      ? 'animate-led-zoom'
      : settings.playback.transitionType === 'flip'
      ? 'animate-led-flip'
      : 'animate-led-fade';

  const aspectStyle = (() => {
    const ar = settings.ledDisplay.aspectRatio;
    if (ar === 'fullscreen') return { width: '100vw', height: '100vh' };
    const ratioMap: Record<string, string> = {
      '16:9': '16 / 9',
      '16:10': '16 / 10',
      '21:9': '21 / 9',
      '32:9': '32 / 9',
    };
    return {
      aspectRatio: ratioMap[ar] ?? '16 / 9',
      width: 'min(100vw, 100%)',
      maxHeight: '100vh',
    };
  })();

  const qrCornerClass = (() => {
    switch (settings.ledDisplay.qrCorner) {
      case 'bottom-right':
        return 'bottom-5 right-5';
      case 'top-left':
        return 'top-5 left-5';
      case 'top-right':
        return 'top-5 right-5';
      case 'bottom-left':
      default:
        return 'bottom-5 left-5';
    }
  })();

  const progressPct =
    slideTotalSec > 0 ? Math.max(0, Math.min(100, ((slideTotalSec - remainingSec) / slideTotalSec) * 100)) : 0;

  return (
    <div
      onMouseMove={revealHud}
      onClick={revealHud}
      className={`relative flex min-h-screen w-screen items-center justify-center overflow-hidden bg-black ${
        showHud ? 'cursor-default' : 'cursor-none'
      }`}
    >
      {/* Main LED Canvas Container */}
      <div
        className="relative flex flex-col justify-between overflow-hidden shadow-2xl"
        style={{
          ...aspectStyle,
          background: theme.bgGradient,
          padding: `${settings.ledDisplay.safePaddingPx}px`,
        }}
      >
        {/* Particle Layer */}
        <ParticleLayer
          effect={settings.theme.particleEffect}
          intensity={settings.theme.particleIntensity}
          color={theme.particleColor}
        />

        {/* Top Header Event Badge */}
        {settings.ledDisplay.showHeaderBadge && (
          <header className="relative z-20 flex items-center justify-between gap-4">
            <div className="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-black/30 px-4 py-1.5 backdrop-blur-md">
              <Sparkles className="h-4 w-4" style={{ color: theme.accentColor }} />
              <span className="text-sm font-bold tracking-wide" style={{ color: theme.textColor }}>
                {settings.branding.eventTitle}
              </span>
              {settings.branding.eventSubtitle && (
                <span className="hidden text-xs opacity-75 md:inline" style={{ color: theme.mutedTextColor }}>
                  • {settings.branding.eventSubtitle}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs font-medium text-white/70">
              {ledState.isPaused && (
                <span className="rounded-full bg-amber-500/20 px-3 py-1 font-bold text-amber-300">
                  PAUSED
                </span>
              )}
              <span className="hidden rounded-full border border-white/10 bg-black/25 px-3 py-1 md:inline">
                {settings.branding.footerNote}
              </span>
            </div>
          </header>
        )}

        {/* Center Stage: Idle 3D Swivel Logo + Side QR OR Active Greeting */}
        <main className="relative z-20 flex flex-1 items-center justify-center overflow-hidden">
          {displayMode === 'idle' || displayMode === 'interlude' ? (
            <div
              key={`idle-${slideKey}`}
              className={`flex w-full max-w-6xl flex-col items-center justify-center gap-10 px-6 md:flex-row md:gap-16 ${transitionClass}`}
            >
              {/* 3D Swivel Loop Logo */}
              <div className="flex flex-col items-center">
                <SwivelLogo3D
                  branding={settings.branding}
                  accentColor={theme.accentColor}
                  sizePx={300}
                />
              </div>

              {/* QR Code Beside Logo + Call to Action */}
              <div className="flex flex-col items-center gap-6 text-center md:flex-row md:text-left">
                <QrCodeBox
                  url={qrUrl}
                  size={210}
                  accentColor={theme.accentColor}
                  label="Scan QR Code"
                />
                <div className="max-w-md space-y-3">
                  <div
                    className="inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-bold uppercase tracking-widest"
                    style={{ backgroundColor: `${theme.accentColor}25`, color: theme.accentColor }}
                  >
                    {displayMode === 'interlude' ? 'Sedang Tayang' : 'Interaktif LED Wall'}
                  </div>
                  <h1
                    className="font-display text-3xl font-bold leading-tight md:text-5xl"
                    style={{ color: theme.textColor }}
                  >
                    {settings.branding.ctaTitle}
                  </h1>
                  <p className="text-base leading-relaxed md:text-xl" style={{ color: theme.mutedTextColor }}>
                    {settings.branding.ctaSubtitle}
                  </p>
                </div>
              </div>
            </div>
          ) : activeGreeting ? (
            <div key={`${activeGreeting.id}-${slideKey}`} className={`h-full w-full ${transitionClass}`}>
              <GreetingRenderer
                templateId={activeGreeting.templateId}
                name={activeGreeting.name}
                message={activeGreeting.message}
                photoUrl={activeGreeting.photoUrl}
                eventTitle={settings.branding.eventTitle}
                theme={theme}
              />
            </div>
          ) : null}
        </main>

        {/* Pinned Persistent QR Code (Default: Pojok Kiri Bawah) while greetings are active */}
        {displayMode === 'greeting' && (
          <div className={`absolute z-30 transition-all duration-300 ${qrCornerClass}`}>
            <QrCodeBox
              url={qrUrl}
              size={settings.ledDisplay.qrSizePx}
              label={settings.branding.qrBadgeText}
              accentColor={theme.accentColor}
              compact
            />
          </div>
        )}

        {/* Bottom Progress Bar */}
        {settings.playback.showProgressBar && displayMode !== 'idle' && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 h-1.5 bg-black/30">
            <div
              className="h-full transition-all duration-1000 ease-linear"
              style={{
                width: `${progressPct}%`,
                backgroundColor: theme.accentColor,
              }}
            />
          </div>
        )}
      </div>

      {/* Subtle Auto-Hiding Operator HUD */}
      <div
        className={`fixed right-5 top-5 z-50 flex items-center gap-2 rounded-2xl border border-white/15 bg-stone-950/85 px-3 py-2 text-xs text-white shadow-2xl backdrop-blur-md transition-opacity duration-300 ${
          showHud ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-semibold ${
            connected ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
          }`}
        >
          <Radio className="h-3.5 w-3.5" />
          {connected ? 'Live' : 'Reconnecting'}
        </span>

        <button
          type="button"
          onClick={() => api.sendLedCommand({ type: ledState.isPaused ? 'RESUME' : 'PAUSE' })}
          className="rounded-lg bg-white/10 p-2 hover:bg-white/20"
          title={ledState.isPaused ? 'Lanjutkan Rotasi' : 'Jeda'}
        >
          {ledState.isPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
        </button>

        <button
          type="button"
          onClick={() => api.sendLedCommand({ type: 'NEXT' })}
          className="rounded-lg bg-white/10 p-2 hover:bg-white/20"
          title="Ucapan Berikutnya"
        >
          <SkipForward className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={toggleFullscreen}
          className="rounded-lg bg-white/10 p-2 hover:bg-white/20"
          title="Fullscreen"
        >
          {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
        </button>

        <a
          href="/admin"
          className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 font-bold text-stone-950 hover:bg-amber-400"
        >
          <Settings2 className="h-3.5 w-3.5" />
          Admin
        </a>
      </div>
    </div>
  );
}
