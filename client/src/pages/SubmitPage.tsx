import { useEffect, useMemo, useState } from 'react';
import { Camera, CheckCircle2, ImagePlus, Send, Sparkles, Wand2, ZoomIn } from 'lucide-react';
import { TEMPLATE_CATALOG } from '@shared/defaults';
import type { TemplateId } from '@shared/types';
import { api } from '../lib/api';
import { useRealtimeState } from '../lib/ws';
import { resolveTheme } from '../lib/themes';
import { processGuestPhoto } from '../lib/imageUtils';
import { GreetingRenderer } from '../components/GreetingRenderer';
import { ParticleLayer } from '../components/ParticleLayer';

const SAMPLE_WISHES = [
  'Selamat Hari Natal! Semoga damai, kasih, dan sukacita selalu menyertai kita semua.',
  'Merry Christmas & Happy New Year! Tuhan memberkati langkah kita di tahun yang baru.',
  'Damai Natal membawa harapan baru bagi keluarga dan sahabat tercinta.',
];

export function SubmitPage() {
  const { settings } = useRealtimeState('guest');
  const theme = resolveTheme(settings.theme);

  const enabledTemplates = useMemo(
    () =>
      TEMPLATE_CATALOG.filter((t) =>
        settings.moderation.enabledTemplates.includes(t.id)
      ),
    [settings.moderation.enabledTemplates]
  );

  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [templateId, setTemplateId] = useState<TemplateId>(settings.moderation.defaultTemplateId);

  const [rawFile, setRawFile] = useState<File | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [processedBlob, setProcessedBlob] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!settings.moderation.enabledTemplates.includes(templateId)) {
      setTemplateId(settings.moderation.defaultTemplateId);
    }
  }, [settings.moderation.enabledTemplates, settings.moderation.defaultTemplateId, templateId]);

  useEffect(() => {
    if (!rawFile) return;
    let active = true;
    processGuestPhoto(rawFile, { zoom, offsetX, offsetY })
      .then(({ blob, previewUrl: url }) => {
        if (!active) return;
        setProcessedBlob(blob);
        setPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });
      })
      .catch((err: Error) => {
        if (active) setError(err.message);
      });
    return () => {
      active = false;
    };
  }, [rawFile, zoom, offsetX, offsetY]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setZoom(1);
    setOffsetX(0);
    setOffsetY(0);
    setRawFile(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!processedBlob) {
      setError('Silakan pilih atau ambil foto terlebih dahulu.');
      return;
    }
    if (!name.trim()) {
      setError('Nama pengirim wajib diisi.');
      return;
    }
    if (!message.trim()) {
      setError('Tuliskan ucapan Natalmu terlebih dahulu.');
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('name', name.trim());
      fd.append('message', message.trim());
      fd.append(
        'templateId',
        settings.moderation.allowGuestTemplateSelect
          ? templateId
          : settings.moderation.defaultTemplateId
      );
      fd.append('photo', processedBlob, 'greeting.jpg');

      await api.submitGreeting(fd);
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengirim ucapan.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setName('');
    setMessage('');
    setRawFile(null);
    setProcessedBlob(null);
    setPreviewUrl('');
    setZoom(1);
    setOffsetX(0);
    setOffsetY(0);
    setSubmitted(false);
    setError('');
  };

  return (
    <div
      className="relative min-h-screen w-full overflow-x-hidden pb-12"
      style={{ background: theme.bgGradient }}
    >
      <ParticleLayer effect="snow" intensity="low" color={theme.particleColor} />

      <div className="relative z-10 mx-auto max-w-xl px-4 pt-6">
        {/* Header */}
        <header className="mb-6 text-center">
          <div
            className="mx-auto mb-2 inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/30 px-4 py-1 text-xs font-bold uppercase tracking-widest backdrop-blur"
            style={{ color: theme.accentColor }}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{settings.branding.eventTitle}</span>
          </div>
          <h1 className="font-display text-2xl font-bold sm:text-3xl" style={{ color: theme.textColor }}>
            Kirim Ucapan ke Layar LED
          </h1>
          <p className="mt-1 text-sm" style={{ color: theme.mutedTextColor }}>
            Unggah foto terbaikmu dan bagikan sukacita Natal bersama!
          </p>
        </header>

        {submitted ? (
          <div className="rounded-3xl border border-white/20 bg-black/45 p-8 text-center shadow-2xl backdrop-blur-xl">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300">
              <CheckCircle2 className="h-10 w-10" />
            </div>
            <h2 className="font-display text-2xl font-bold text-white">Ucapan Terkirim!</h2>
            <p className="mt-2 text-sm leading-relaxed text-white/80">
              Terima kasih, <span className="font-bold text-amber-300">{name}</span>. Ucapanmu
              sudah masuk ke panel moderasi panitia dan akan segera tayang di layar LED besar!
            </p>
            <button
              type="button"
              onClick={resetForm}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-bold text-stone-950 shadow-lg transition hover:brightness-110"
              style={{ backgroundColor: theme.accentColor }}
            >
              <Send className="h-4 w-4" />
              Kirim Ucapan Lagi
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="space-y-5 rounded-3xl border border-white/15 bg-black/45 p-5 shadow-2xl backdrop-blur-xl sm:p-6"
          >
            {/* 1. Photo Upload & Crop */}
            <div>
              <label className="mb-2 block text-sm font-bold text-white">1. Foto Kamu / Keluarga</label>
              {!previewUrl ? (
                <label className="flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-white/25 bg-white/5 px-4 py-8 text-center transition hover:border-amber-400/70 hover:bg-white/10">
                  <div
                    className="flex h-14 w-14 items-center justify-center rounded-2xl text-stone-950 shadow-lg"
                    style={{ backgroundColor: theme.accentColor }}
                  >
                    <Camera className="h-7 w-7" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white">Ketuk untuk Ambil / Pilih Foto</p>
                    <p className="mt-0.5 text-xs text-white/60">Format JPG, PNG, atau WebP</p>
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              ) : (
                <div className="space-y-3 rounded-2xl border border-white/15 bg-black/35 p-3">
                  <div className="flex items-center gap-4">
                    <img
                      src={previewUrl}
                      alt="Preview"
                      className="h-24 w-24 shrink-0 rounded-2xl border-2 object-cover shadow"
                      style={{ borderColor: theme.accentColor }}
                    />
                    <div className="flex-1 space-y-2 text-xs">
                      <div className="flex items-center justify-between text-white/80">
                        <span className="inline-flex items-center gap-1 font-semibold">
                          <ZoomIn className="h-3.5 w-3.5" /> Zoom Foto
                        </span>
                        <span>{zoom.toFixed(1)}x</span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={2.4}
                        step={0.05}
                        value={zoom}
                        onChange={(e) => setZoom(Number(e.target.value))}
                        className="w-full accent-amber-400"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <span className="text-[11px] text-white/60">Geser Kiri/Kanan</span>
                          <input
                            type="range"
                            min={-0.5}
                            max={0.5}
                            step={0.05}
                            value={offsetX}
                            onChange={(e) => setOffsetX(Number(e.target.value))}
                            className="w-full accent-amber-400"
                          />
                        </div>
                        <div>
                          <span className="text-[11px] text-white/60">Geser Atas/Bawah</span>
                          <input
                            type="range"
                            min={-0.5}
                            max={0.5}
                            step={0.05}
                            value={offsetY}
                            onChange={(e) => setOffsetY(Number(e.target.value))}
                            className="w-full accent-amber-400"
                          />
                        </div>
                      </div>
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1 text-xs font-semibold text-white hover:bg-white/20">
                        <ImagePlus className="h-3.5 w-3.5" />
                        Ganti Foto
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleFileChange}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 2. Sender Name */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-sm font-bold text-white" htmlFor="guest-name">
                  2. Nama Pengirim
                </label>
                <span className="text-xs text-white/60">
                  {name.length}/{settings.moderation.maxNameLength}
                </span>
              </div>
              <input
                id="guest-name"
                type="text"
                maxLength={settings.moderation.maxNameLength}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Keluarga Budi Santoso"
                className="w-full rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm text-white placeholder:text-white/40 focus:border-amber-400 focus:outline-none"
              />
            </div>

            {/* 3. Message */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-sm font-bold text-white" htmlFor="guest-message">
                  3. Ucapan Natal
                </label>
                <span className="text-xs text-white/60">
                  {message.length}/{settings.moderation.maxMessageLength}
                </span>
              </div>
              <textarea
                id="guest-message"
                rows={3}
                maxLength={settings.moderation.maxMessageLength}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tulis ucapan atau doa Natal terbaikmu..."
                className="w-full rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm text-white placeholder:text-white/40 focus:border-amber-400 focus:outline-none"
              />

              {/* Quick Inspirations */}
              <div className="mt-2 flex flex-wrap gap-1.5">
                {SAMPLE_WISHES.map((wish, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setMessage(wish.slice(0, settings.moderation.maxMessageLength))}
                    className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] text-white/80 hover:bg-white/15"
                  >
                    <Wand2 className="h-3 w-3 text-amber-300" />
                    Inspirasi {idx + 1}
                  </button>
                ))}
              </div>
            </div>

            {/* 4. Template Picker */}
            {settings.moderation.allowGuestTemplateSelect && enabledTemplates.length > 0 && (
              <div>
                <label className="mb-2 block text-sm font-bold text-white">
                  4. Pilih Template Tampilan LED
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {enabledTemplates.map((tpl) => {
                    const selected = templateId === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => setTemplateId(tpl.id)}
                        className={`rounded-xl border p-2.5 text-left transition ${
                          selected
                            ? 'border-amber-400 bg-amber-400/20 shadow-lg'
                            : 'border-white/15 bg-white/5 hover:bg-white/10'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-bold text-white">{tpl.name}</span>
                        </div>
                        <span className="mt-1 inline-block rounded bg-black/30 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                          {tpl.badge}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Live Mini Preview */}
            {(previewUrl || name || message) && (
              <div>
                <div className="mb-1.5 text-xs font-bold uppercase tracking-wider text-white/70">
                  Pratinjau Kartu di Layar LED
                </div>
                <div
                  className="overflow-hidden rounded-2xl border border-white/15"
                  style={{ background: theme.bgGradient }}
                >
                  <GreetingRenderer
                    templateId={
                      settings.moderation.allowGuestTemplateSelect
                        ? templateId
                        : settings.moderation.defaultTemplateId
                    }
                    name={name || 'Nama Pengirim'}
                    message={message || 'Selamat Hari Natal! Damai menyertai kita semua.'}
                    photoUrl={
                      previewUrl ||
                      'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" fill="%23451a03"/><text x="50%" y="52%" dominant-baseline="middle" text-anchor="middle" fill="%23fde68a" font-size="48">🎄</text></svg>'
                    }
                    eventTitle={settings.branding.eventTitle}
                    theme={theme}
                    compact
                  />
                </div>
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-rose-400/40 bg-rose-500/20 px-4 py-2.5 text-xs font-semibold text-rose-200">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-4 text-base font-extrabold text-stone-950 shadow-xl transition hover:brightness-110 disabled:opacity-50"
              style={{ backgroundColor: theme.accentColor }}
            >
              <Send className="h-5 w-5" />
              {submitting ? 'Mengirim Ucapan...' : 'Kirim Ucapan Natal'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
