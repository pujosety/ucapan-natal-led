import { useEffect, useState } from 'react';
import { Palette, RotateCcw, Save, ShieldCheck, Sparkles, Upload } from 'lucide-react';
import { TEMPLATE_CATALOG, THEME_PRESETS } from '@shared/defaults';
import type {
  AppSettings,
  LogoSpinStyle,
  ParticleEffect,
  ParticleIntensity,
  TemplateId,
  ThemeId,
} from '@shared/types';
import { api } from '../../lib/api';
import { resolveTheme } from '../../lib/themes';
import { SwivelLogo3D } from '../SwivelLogo3D';
import { QrCodeBox } from '../QrCodeBox';

interface BrandingThemeTabProps {
  settings: AppSettings;
  onNotify: (msg: string) => void;
}

export function BrandingThemeTab({ settings, onNotify }: BrandingThemeTabProps) {
  const [draft, setDraft] = useState<AppSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [lanUrls, setLanUrls] = useState<string[]>([]);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  useEffect(() => {
    api
      .getNetworkInfo()
      .then(({ port, lanIps }) => {
        setLanUrls(lanIps.map((ip) => `http://${ip}:${port}`));
      })
      .catch(() => {});
  }, []);

  const previewTheme = resolveTheme(draft.theme);
  const effectiveQrUrl = (() => {
    const base = draft.branding.qrBaseUrl.trim() || lanUrls[0] || window.location.origin;
    const clean = base.replace(/\/+$/, '');
    return clean.endsWith('/submit') ? clean : `${clean}/submit`;
  })();

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.updateSettings(draft);
      onNotify('Pengaturan tema, branding & moderasi tersimpan dan langsung aktif di LED.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    try {
      const res = await api.uploadLogo(file);
      setDraft(res.settings);
      onNotify('Logo 3D berhasil diperbarui!');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal mengunggah logo.');
    } finally {
      setUploadingLogo(false);
    }
  };

  const resetDefaultLogo = async () => {
    const updated = await api.updateSettings({
      branding: { ...draft.branding, logoUrl: null, logoMode: 'default-emblem' },
    });
    setDraft(updated);
    onNotify('Logo dikembalikan ke Emblem Natal 3D bawaan.');
  };

  const toggleEnabledTemplate = (id: TemplateId) => {
    const current = draft.moderation.enabledTemplates;
    const exists = current.includes(id);
    if (exists && current.length === 1) return; // keep at least 1
    const next = exists ? current.filter((x) => x !== id) : [...current, id];
    setDraft({
      ...draft,
      moderation: {
        ...draft.moderation,
        enabledTemplates: next,
        defaultTemplateId: next.includes(draft.moderation.defaultTemplateId)
          ? draft.moderation.defaultTemplateId
          : next[0],
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Save Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/25 bg-amber-500/10 px-4 py-3">
        <p className="text-xs text-amber-100">
          Sesuaikan tema, logo 3D swivel, kalimat ajakan QR, dan aturan template di bawah ini.
        </p>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-extrabold text-stone-950 shadow hover:bg-amber-300 disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Menyimpan...' : 'Simpan & Terapkan ke LED'}
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* 1. Branding & Logo 3D Swivel */}
        <section className="space-y-4 rounded-2xl border border-white/10 bg-stone-900/70 p-5">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <Sparkles className="h-4 w-4 text-amber-400" />
            <span>Branding & Logo 3D Swivel Loop</span>
          </div>

          <div className="flex flex-col items-center gap-4 rounded-2xl border border-white/10 bg-black/40 p-4 sm:flex-row">
            <div className="flex h-40 w-40 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-stone-950">
              <SwivelLogo3D
                branding={draft.branding}
                accentColor={previewTheme.accentColor}
                sizePx={130}
              />
            </div>
            <div className="flex-1 space-y-2.5 text-xs">
              <p className="text-white/75">
                Unggah logo PNG/SVG transparan (otomatis dibuat efek 3D tebal) atau model 3D <code>.glb</code>.
              </p>
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 font-bold text-stone-950 hover:bg-amber-300">
                  <Upload className="h-3.5 w-3.5" />
                  {uploadingLogo ? 'Mengunggah...' : 'Upload Logo'}
                  <input
                    type="file"
                    accept="image/*,.glb,.gltf"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                </label>
                <button
                  type="button"
                  onClick={resetDefaultLogo}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 font-semibold text-white hover:bg-white/20"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Emblem Default
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs text-white/70">Gaya Putar 3D</label>
              <select
                value={draft.branding.logoSpinStyle}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    branding: {
                      ...draft.branding,
                      logoSpinStyle: e.target.value as LogoSpinStyle,
                    },
                  })
                }
                className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white"
              >
                <option value="continuous-360">360° Loop Penuh</option>
                <option value="swivel-pendulum">Swivel Bolak-Balik</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-white/70">
                Kecepatan ({draft.branding.logoSpinSpeedSec}s)
              </label>
              <input
                type="range"
                min={3}
                max={20}
                value={draft.branding.logoSpinSpeedSec}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    branding: { ...draft.branding, logoSpinSpeedSec: Number(e.target.value) },
                  })
                }
                className="w-full accent-amber-400"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-white/70">
                Ketebalan 3D ({draft.branding.logoDepthPx}px)
              </label>
              <input
                type="range"
                min={4}
                max={26}
                value={draft.branding.logoDepthPx}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    branding: { ...draft.branding, logoDepthPx: Number(e.target.value) },
                  })
                }
                className="w-full accent-amber-400"
              />
            </div>
          </div>

          <div className="grid gap-3">
            <div>
              <label className="mb-1 block text-xs text-white/70">Judul Acara</label>
              <input
                type="text"
                value={draft.branding.eventTitle}
                onChange={(e) =>
                  setDraft({ ...draft, branding: { ...draft.branding, eventTitle: e.target.value } })
                }
                className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-white/70">Subjudul / Tagline</label>
              <input
                type="text"
                value={draft.branding.eventSubtitle}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    branding: { ...draft.branding, eventSubtitle: e.target.value },
                  })
                }
                className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-white/70">
                Kalimat Ajakan Utama (Tampil saat Idle di sebelah Logo 3D)
              </label>
              <input
                type="text"
                value={draft.branding.ctaTitle}
                onChange={(e) =>
                  setDraft({ ...draft, branding: { ...draft.branding, ctaTitle: e.target.value } })
                }
                className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-white/70">Deskripsi Ajakan Scan QR</label>
              <textarea
                rows={2}
                value={draft.branding.ctaSubtitle}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    branding: { ...draft.branding, ctaSubtitle: e.target.value },
                  })
                }
                className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs text-white/70">Label QR Pojok Kiri Bawah</label>
                <input
                  type="text"
                  value={draft.branding.qrBadgeText}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      branding: { ...draft.branding, qrBadgeText: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-white/70">Footer Badge</label>
                <input
                  type="text"
                  value={draft.branding.footerNote}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      branding: { ...draft.branding, footerNote: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white"
                />
              </div>
            </div>
          </div>
        </section>

        {/* 2. Theme, Particles & QR Network URL */}
        <div className="space-y-6">
          <section className="space-y-4 rounded-2xl border border-white/10 bg-stone-900/70 p-5">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <Palette className="h-4 w-4 text-amber-400" />
              <span>Tema Visual & Efek Partikel</span>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {Object.values(THEME_PRESETS).map((preset) => {
                const selected = draft.theme.themeId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        theme: {
                          ...draft.theme,
                          themeId: preset.id as ThemeId,
                          customPrimaryColor: null,
                          customAccentColor: null,
                        },
                      })
                    }
                    className={`flex items-center gap-3 rounded-xl border p-3 text-left transition ${
                      selected
                        ? 'border-amber-400 bg-amber-400/15'
                        : 'border-white/10 bg-black/30 hover:bg-white/5'
                    }`}
                  >
                    <div
                      className="h-9 w-9 shrink-0 rounded-lg border border-white/25"
                      style={{ background: preset.bgGradient }}
                    />
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold text-white">{preset.name}</div>
                      <div className="truncate text-[11px] text-white/60">{preset.description}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label className="mb-1 block text-xs text-white/70">Efek Partikel</label>
                <select
                  value={draft.theme.particleEffect}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      theme: { ...draft.theme, particleEffect: e.target.value as ParticleEffect },
                    })
                  }
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white"
                >
                  <option value="snow">Salju Turun</option>
                  <option value="bokeh">Golden Bokeh</option>
                  <option value="sparkles">Kilau Bintang</option>
                  <option value="none">Tanpa Partikel</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-white/70">Intensitas Partikel</label>
                <select
                  value={draft.theme.particleIntensity}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      theme: {
                        ...draft.theme,
                        particleIntensity: e.target.value as ParticleIntensity,
                      },
                    })
                  }
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white"
                >
                  <option value="low">Ringan</option>
                  <option value="medium">Sedang</option>
                  <option value="high">Meriah</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs text-white/70">Warna Aksen Kustom</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={previewTheme.accentColor}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        theme: { ...draft.theme, customAccentColor: e.target.value },
                      })
                    }
                    className="h-9 w-12 cursor-pointer rounded border border-white/20 bg-transparent"
                  />
                  <span className="text-xs text-white/70">{previewTheme.accentColor}</span>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs text-white/70">Warna Primer Kustom</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={previewTheme.primaryColor}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        theme: { ...draft.theme, customPrimaryColor: e.target.value },
                      })
                    }
                    className="h-9 w-12 cursor-pointer rounded border border-white/20 bg-transparent"
                  />
                  <span className="text-xs text-white/70">{previewTheme.primaryColor}</span>
                </div>
              </div>
            </div>
          </section>

          {/* QR Base URL & Preview */}
          <section className="space-y-3 rounded-2xl border border-white/10 bg-stone-900/70 p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-white">Target URL QR Code Pengunjung</span>
              {lanUrls[0] && (
                <button
                  type="button"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      branding: { ...draft.branding, qrBaseUrl: lanUrls[0] },
                    })
                  }
                  className="rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-amber-300 hover:bg-white/20"
                >
                  Pakai IP Wi-Fi ({lanUrls[0]})
                </button>
              )}
            </div>
            <input
              type="text"
              value={draft.branding.qrBaseUrl}
              onChange={(e) =>
                setDraft({ ...draft, branding: { ...draft.branding, qrBaseUrl: e.target.value } })
              }
              placeholder="Kosongkan untuk auto-detect, atau isi misal https://natal.domain.com"
              className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white"
            />
            <div className="flex items-center gap-4 pt-1">
              <QrCodeBox url={effectiveQrUrl} size={86} compact accentColor={previewTheme.accentColor} />
              <div className="min-w-0 text-xs text-white/75">
                <div className="font-bold text-white">Tujuan Scan QR:</div>
                <div className="mt-1 break-all text-amber-300">{effectiveQrUrl}</div>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* 3. Moderation & Template Rules */}
      <section className="space-y-4 rounded-2xl border border-white/10 bg-stone-900/70 p-5">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <ShieldCheck className="h-4 w-4 text-amber-400" />
          <span>Pengaturan Template Tamu, Filter & Keamanan Admin</span>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs text-white/70">Maks Karakter Nama</label>
            <input
              type="number"
              min={10}
              max={80}
              value={draft.moderation.maxNameLength}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  moderation: { ...draft.moderation, maxNameLength: Number(e.target.value) },
                })
              }
              className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-white/70">Maks Karakter Ucapan</label>
            <input
              type="number"
              min={40}
              max={400}
              value={draft.moderation.maxMessageLength}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  moderation: { ...draft.moderation, maxMessageLength: Number(e.target.value) },
                })
              }
              className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-white/70">Template Default</label>
            <select
              value={draft.moderation.defaultTemplateId}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  moderation: {
                    ...draft.moderation,
                    defaultTemplateId: e.target.value as TemplateId,
                  },
                })
              }
              className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white"
            >
              {TEMPLATE_CATALOG.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs text-white/70">PIN Admin (opsional)</label>
            <input
              type="text"
              placeholder="Kosong = tanpa PIN"
              value={draft.moderation.adminPin}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  moderation: { ...draft.moderation, adminPin: e.target.value },
                })
              }
              className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-6 pt-1 text-xs">
          <label className="inline-flex cursor-pointer items-center gap-2 text-white">
            <input
              type="checkbox"
              checked={draft.moderation.allowGuestTemplateSelect}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  moderation: {
                    ...draft.moderation,
                    allowGuestTemplateSelect: e.target.checked,
                  },
                })
              }
              className="h-4 w-4 accent-amber-400"
            />
            Izinkan pengunjung memilih template sendiri
          </label>

          <label className="inline-flex cursor-pointer items-center gap-2 text-white">
            <input
              type="checkbox"
              checked={draft.moderation.profanityFilterEnabled}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  moderation: {
                    ...draft.moderation,
                    profanityFilterEnabled: e.target.checked,
                  },
                })
              }
              className="h-4 w-4 accent-amber-400"
            />
            Aktifkan sensor kata kasar otomatis
          </label>
        </div>

        <div>
          <div className="mb-2 text-xs font-semibold text-white/70">
            Template Aktif yang Bisa Dipilih:
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {TEMPLATE_CATALOG.map((tpl) => {
              const active = draft.moderation.enabledTemplates.includes(tpl.id);
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => toggleEnabledTemplate(tpl.id)}
                  className={`rounded-xl border p-2.5 text-left text-xs transition ${
                    active
                      ? 'border-emerald-400/60 bg-emerald-500/15 text-white'
                      : 'border-white/10 bg-black/30 text-white/50'
                  }`}
                >
                  <div className="font-bold">{tpl.name}</div>
                  <div className="mt-1 text-[10px] opacity-80">{active ? 'Aktif' : 'Nonaktif'}</div>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
