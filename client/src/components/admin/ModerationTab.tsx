import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CalendarClock,
  Check,
  CheckCheck,
  Edit3,
  Pin,
  PinOff,
  Search,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { TEMPLATE_CATALOG } from '@shared/defaults';
import type { Greeting, GreetingStatus, TemplateId } from '@shared/types';
import { api } from '../../lib/api';

interface ModerationTabProps {
  greetings: Greeting[];
  defaultDurationSec: number;
  onNotify: (msg: string) => void;
}

function toLocalDatetimeValue(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function ModerationTab({
  greetings,
  defaultDurationSec,
  onNotify,
}: ModerationTabProps) {
  const [filterStatus, setFilterStatus] = useState<'all' | GreetingStatus>('all');
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [editing, setEditing] = useState<Greeting | null>(null);

  // Edit modal fields
  const [editName, setEditName] = useState('');
  const [editMessage, setEditMessage] = useState('');
  const [editTemplate, setEditTemplate] = useState<TemplateId>('classic-ornament');
  const [editDuration, setEditDuration] = useState<string>('');
  const [editStart, setEditStart] = useState('');
  const [editEnd, setEditEnd] = useState('');

  const counts = useMemo(() => {
    const c = { all: greetings.length, pending: 0, approved: 0, rejected: 0, archived: 0 };
    for (const g of greetings) c[g.status]++;
    return c;
  }, [greetings]);

  const sortedAndFiltered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...greetings]
      .filter((g) => (filterStatus === 'all' ? true : g.status === filterStatus))
      .filter((g) =>
        q ? g.name.toLowerCase().includes(q) || g.message.toLowerCase().includes(q) : true
      )
      .sort((a, b) => {
        if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
        return a.priority - b.priority;
      });
  }, [greetings, filterStatus, search]);

  const openEditModal = (g: Greeting) => {
    setEditing(g);
    setEditName(g.name);
    setEditMessage(g.message);
    setEditTemplate(g.templateId);
    setEditDuration(g.durationOverrideSec ? String(g.durationOverrideSec) : '');
    setEditStart(toLocalDatetimeValue(g.scheduleStart));
    setEditEnd(toLocalDatetimeValue(g.scheduleEnd));
  };

  const saveEdit = async () => {
    if (!editing) return;
    await api.updateGreeting(editing.id, {
      name: editName,
      message: editMessage,
      templateId: editTemplate,
      durationOverrideSec: editDuration ? Math.max(3, Number(editDuration)) : null,
      scheduleStart: editStart ? new Date(editStart).toISOString() : null,
      scheduleEnd: editEnd ? new Date(editEnd).toISOString() : null,
    });
    setEditing(null);
    onNotify('Perubahan ucapan & jadwal berhasil disimpan.');
  };

  const changeStatus = async (id: string, status: GreetingStatus) => {
    await api.updateGreeting(id, { status });
    onNotify(
      status === 'approved'
        ? 'Ucapan disetujui dan masuk antrean LED.'
        : status === 'rejected'
        ? 'Ucapan ditolak.'
        : 'Status ucapan diperbarui.'
    );
  };

  const togglePin = async (g: Greeting) => {
    await api.updateGreeting(g.id, { isPinned: !g.isPinned });
    onNotify(!g.isPinned ? 'Ucapan dipin ke prioritas atas.' : 'Pin dilepas.');
  };

  const movePriority = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= sortedAndFiltered.length) return;
    const reordered = [...sortedAndFiltered];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIdx, 0, moved);
    const remainingIds = greetings
      .map((g) => g.id)
      .filter((id) => !reordered.some((r) => r.id === id));
    await api.reorderGreetings([...reordered.map((r) => r.id), ...remainingIds]);
    onNotify('Urutan tayang diperbarui.');
  };

  const pushNow = async (g: Greeting) => {
    if (g.status !== 'approved') {
      await api.updateGreeting(g.id, { status: 'approved' });
    }
    await api.sendLedCommand({ type: 'PUSH_NOW', greetingId: g.id });
    onNotify(`"${g.name}" langsung ditayangkan di layar LED!`);
  };

  const handleDelete = async (id: string) => {
    await api.deleteGreeting(id);
    setSelectedIds((prev) => prev.filter((x) => x !== id));
    onNotify('Ucapan dihapus permanen.');
  };

  const handleBulkStatus = async (status: GreetingStatus) => {
    if (selectedIds.length === 0) return;
    await api.bulkUpdateStatus(selectedIds, status);
    setSelectedIds([]);
    onNotify(`${selectedIds.length} ucapan diperbarui ke ${status}.`);
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const getScheduleBadge = (g: Greeting) => {
    const now = Date.now();
    const start = g.scheduleStart ? new Date(g.scheduleStart).getTime() : null;
    const end = g.scheduleEnd ? new Date(g.scheduleEnd).getTime() : null;
    if (start && now < start) {
      return { text: `Mulai ${new Date(start).toLocaleString('id-ID')}`, cls: 'bg-sky-500/20 text-sky-300' };
    }
    if (end && now > end) {
      return { text: 'Jadwal Berakhir', cls: 'bg-stone-600/40 text-stone-300' };
    }
    if (start || end) {
      return { text: 'Jadwal Aktif', cls: 'bg-emerald-500/20 text-emerald-300' };
    }
    return null;
  };

  return (
    <div className="space-y-5">
      {/* Filter Bar & Bulk Actions */}
      <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-stone-900/70 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['all', 'Semua', counts.all],
              ['pending', 'Menunggu', counts.pending],
              ['approved', 'Disetujui', counts.approved],
              ['rejected', 'Ditolak', counts.rejected],
              ['archived', 'Arsip', counts.archived],
            ] as const
          ).map(([key, label, count]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilterStatus(key)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                filterStatus === key
                  ? 'bg-amber-400 text-stone-950'
                  : 'bg-white/5 text-white/75 hover:bg-white/10'
              }`}
            >
              {label} ({count})
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:w-64 sm:flex-none">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama atau ucapan..."
              className="w-full rounded-xl border border-white/15 bg-black/40 py-2 pl-9 pr-3 text-xs text-white placeholder:text-white/40 focus:border-amber-400 focus:outline-none"
            />
          </div>

          {selectedIds.length > 0 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleBulkStatus('approved')}
                className="inline-flex items-center gap-1 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-bold text-stone-950 hover:bg-emerald-400"
              >
                <CheckCheck className="h-3.5 w-3.5" /> Setujui ({selectedIds.length})
              </button>
              <button
                type="button"
                onClick={() => handleBulkStatus('rejected')}
                className="inline-flex items-center gap-1 rounded-xl bg-rose-500/80 px-3 py-2 text-xs font-bold text-white hover:bg-rose-500"
              >
                <X className="h-3.5 w-3.5" /> Tolak
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Greetings List */}
      {sortedAndFiltered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 bg-stone-900/40 p-12 text-center text-sm text-white/60">
          Belum ada ucapan pada kategori ini. Pengunjung dapat scan QR di layar LED untuk mengirim ucapan!
        </div>
      ) : (
        <div className="grid gap-3">
          {sortedAndFiltered.map((g, idx) => {
            const tplName =
              TEMPLATE_CATALOG.find((t) => t.id === g.templateId)?.name ?? g.templateId;
            const schedBadge = getScheduleBadge(g);
            const checked = selectedIds.includes(g.id);

            return (
              <div
                key={g.id}
                className={`flex flex-col gap-4 rounded-2xl border p-4 transition sm:flex-row sm:items-center ${
                  g.status === 'pending'
                    ? 'border-amber-400/40 bg-amber-500/5'
                    : 'border-white/10 bg-stone-900/70'
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleSelect(g.id)}
                    className="mt-1 h-4 w-4 accent-amber-400"
                  />
                  <img
                    src={g.photoUrl}
                    alt={g.name}
                    className="h-20 w-20 shrink-0 rounded-xl border border-white/15 object-cover"
                  />
                </div>

                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-white">{g.name}</span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                        g.status === 'approved'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : g.status === 'pending'
                          ? 'bg-amber-500/25 text-amber-300'
                          : g.status === 'rejected'
                          ? 'bg-rose-500/20 text-rose-300'
                          : 'bg-stone-600/30 text-stone-300'
                      }`}
                    >
                      {g.status}
                    </span>
                    {g.isPinned && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                        <Pin className="h-3 w-3" /> Pinned
                      </span>
                    )}
                    <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-medium text-white/80">
                      {tplName}
                    </span>
                    <span className="text-[11px] text-white/50">
                      {g.durationOverrideSec ?? defaultDurationSec}s • Tayang {g.playCount}x
                    </span>
                    {schedBadge && (
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${schedBadge.cls}`}
                      >
                        <CalendarClock className="h-3 w-3" />
                        {schedBadge.text}
                      </span>
                    )}
                  </div>

                  <p className="text-sm leading-relaxed text-white/85">“{g.message}”</p>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-1.5 sm:justify-end">
                  {g.status !== 'approved' && (
                    <button
                      type="button"
                      onClick={() => changeStatus(g.id, 'approved')}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-bold text-stone-950 hover:bg-emerald-400"
                    >
                      <Check className="h-3.5 w-3.5" /> Setujui
                    </button>
                  )}

                  {g.status !== 'rejected' && (
                    <button
                      type="button"
                      onClick={() => changeStatus(g.id, 'rejected')}
                      className="inline-flex items-center gap-1 rounded-xl bg-rose-500/20 px-3 py-2 text-xs font-bold text-rose-300 hover:bg-rose-500/30"
                    >
                      <X className="h-3.5 w-3.5" /> Tolak
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => pushNow(g)}
                    className="inline-flex items-center gap-1 rounded-xl bg-amber-400/20 px-3 py-2 text-xs font-bold text-amber-300 hover:bg-amber-400/30"
                    title="Tayangkan sekarang di LED"
                  >
                    <Zap className="h-3.5 w-3.5" /> Push Now
                  </button>

                  <button
                    type="button"
                    onClick={() => togglePin(g)}
                    className="rounded-xl bg-white/10 p-2 text-white/80 hover:bg-white/20"
                    title={g.isPinned ? 'Lepas Pin' : 'Pin Prioritas'}
                  >
                    {g.isPinned ? <PinOff className="h-4 w-4 text-amber-300" /> : <Pin className="h-4 w-4" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => movePriority(idx, -1)}
                    disabled={idx === 0}
                    className="rounded-xl bg-white/10 p-2 text-white/80 hover:bg-white/20 disabled:opacity-30"
                    title="Naikkan Urutan"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => movePriority(idx, 1)}
                    disabled={idx === sortedAndFiltered.length - 1}
                    className="rounded-xl bg-white/10 p-2 text-white/80 hover:bg-white/20 disabled:opacity-30"
                    title="Turunkan Urutan"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditModal(g)}
                    className="rounded-xl bg-white/10 p-2 text-white/80 hover:bg-white/20"
                    title="Edit & Jadwal"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(g.id)}
                    className="rounded-xl bg-white/5 p-2 text-rose-300/80 hover:bg-rose-500/20"
                    title="Hapus"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit & Scheduling Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg space-y-4 rounded-3xl border border-white/15 bg-stone-900 p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold text-white">
                Edit Ucapan & Jadwal Tayang
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg bg-white/10 p-1.5 text-white/70 hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <div>
                <label className="mb-1 block text-xs font-semibold text-white/70">Nama</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-white/70">Ucapan</label>
                <textarea
                  rows={3}
                  value={editMessage}
                  onChange={(e) => setEditMessage(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-white/70">Template</label>
                  <select
                    value={editTemplate}
                    onChange={(e) => setEditTemplate(e.target.value as TemplateId)}
                    className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white"
                  >
                    {TEMPLATE_CATALOG.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-white/70">
                    Durasi Khusus (detik)
                  </label>
                  <input
                    type="number"
                    min={3}
                    max={120}
                    placeholder={`Default (${defaultDurationSec}s)`}
                    value={editDuration}
                    onChange={(e) => setEditDuration(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-white/70">
                    Jadwal Mulai (opsional)
                  </label>
                  <input
                    type="datetime-local"
                    value={editStart}
                    onChange={(e) => setEditStart(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-white/70">
                    Jadwal Selesai (opsional)
                  </label>
                  <input
                    type="datetime-local"
                    value={editEnd}
                    onChange={(e) => setEditEnd(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-xl bg-white/10 px-4 py-2 text-xs font-bold text-white hover:bg-white/20"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={saveEdit}
                className="rounded-xl bg-amber-400 px-5 py-2 text-xs font-bold text-stone-950 hover:bg-amber-300"
              >
                Simpan Perubahan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
