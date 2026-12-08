import fs from 'fs';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import { DEFAULT_SETTINGS, sanitizeText } from '../../shared/defaults';
import type {
  AppSettings,
  Greeting,
  GreetingStatus,
  SortOrder,
  TemplateId,
} from '../../shared/types';

export interface DbSchema {
  greetings: Greeting[];
  settings: AppSettings;
}

export function isGreetingScheduledActive(greeting: Greeting, now = new Date()): boolean {
  if (greeting.status !== 'approved') return false;
  const nowMs = now.getTime();
  if (greeting.scheduleStart) {
    const startMs = new Date(greeting.scheduleStart).getTime();
    if (!Number.isNaN(startMs) && nowMs < startMs) return false;
  }
  if (greeting.scheduleEnd) {
    const endMs = new Date(greeting.scheduleEnd).getTime();
    if (!Number.isNaN(endMs) && nowMs > endMs) return false;
  }
  return true;
}

export function sortApprovedQueue(list: Greeting[], sortOrder: SortOrder): Greeting[] {
  const copy = [...list];
  if (sortOrder === 'shuffle') {
    const pinned = copy.filter((g) => g.isPinned).sort((a, b) => a.priority - b.priority);
    const unpinned = copy.filter((g) => !g.isPinned);
    for (let i = unpinned.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [unpinned[i], unpinned[j]] = [unpinned[j], unpinned[i]];
    }
    return [...pinned, ...unpinned];
  }

  return copy.sort((a, b) => {
    if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
    switch (sortOrder) {
      case 'newest-first':
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      case 'fifo':
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      case 'manual-priority':
      default:
        if (a.priority !== b.priority) return a.priority - b.priority;
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    }
  });
}

function deepMergeSettings(base: AppSettings, patch: Partial<AppSettings>): AppSettings {
  return {
    branding: { ...base.branding, ...(patch.branding ?? {}) },
    theme: { ...base.theme, ...(patch.theme ?? {}) },
    playback: { ...base.playback, ...(patch.playback ?? {}) },
    ledDisplay: { ...base.ledDisplay, ...(patch.ledDisplay ?? {}) },
    moderation: { ...base.moderation, ...(patch.moderation ?? {}) },
  };
}

export class AppStore {
  private dataDir: string;
  private uploadsDir: string;
  private dbPath: string;
  private db: DbSchema;

  constructor(baseDataDir = path.resolve(process.cwd(), 'data')) {
    try {
      fs.mkdirSync(baseDataDir, { recursive: true });
      this.dataDir = baseDataDir;
    } catch {
      this.dataDir = path.join(os.tmpdir(), 'ucapan-natal-data');
      fs.mkdirSync(this.dataDir, { recursive: true });
    }
    this.uploadsDir = path.join(this.dataDir, 'uploads');
    this.dbPath = path.join(this.dataDir, 'db.json');

    fs.mkdirSync(this.uploadsDir, { recursive: true });

    this.db = this.load();
  }

  getUploadsDir(): string {
    return this.uploadsDir;
  }

  private load(): DbSchema {
    if (!fs.existsSync(this.dbPath)) {
      const initial: DbSchema = {
        greetings: [],
        settings: structuredClone(DEFAULT_SETTINGS),
      };
      this.persist(initial);
      return initial;
    }

    try {
      const raw = fs.readFileSync(this.dbPath, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<DbSchema>;
      return {
        greetings: Array.isArray(parsed.greetings) ? parsed.greetings : [],
        settings: deepMergeSettings(structuredClone(DEFAULT_SETTINGS), parsed.settings ?? {}),
      };
    } catch {
      const fallback: DbSchema = {
        greetings: [],
        settings: structuredClone(DEFAULT_SETTINGS),
      };
      this.persist(fallback);
      return fallback;
    }
  }

  private persist(data: DbSchema = this.db): void {
    const tmpPath = `${this.dbPath}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
    fs.renameSync(tmpPath, this.dbPath);
  }

  getGreetings(): Greeting[] {
    return [...this.db.greetings];
  }

  getActiveQueue(now = new Date()): Greeting[] {
    const active = this.db.greetings.filter((g) => isGreetingScheduledActive(g, now));
    return sortApprovedQueue(active, this.db.settings.playback.sortOrder);
  }

  getGreetingById(id: string): Greeting | undefined {
    return this.db.greetings.find((g) => g.id === id);
  }

  addGreeting(input: {
    name: string;
    message: string;
    photoUrl: string;
    templateId?: TemplateId;
    status?: GreetingStatus;
  }): Greeting {
    const { maxNameLength, maxMessageLength, profanityFilterEnabled, defaultTemplateId, enabledTemplates } =
      this.db.settings.moderation;

    const cleanName = sanitizeText(input.name, profanityFilterEnabled).slice(0, maxNameLength);
    const cleanMsg = sanitizeText(input.message, profanityFilterEnabled).slice(0, maxMessageLength);

    const chosenTemplate: TemplateId =
      input.templateId && enabledTemplates.includes(input.templateId)
        ? input.templateId
        : defaultTemplateId;

    const maxPriority = this.db.greetings.reduce((max, g) => Math.max(max, g.priority), 0);

    const greeting: Greeting = {
      id: crypto.randomUUID(),
      name: cleanName,
      message: cleanMsg,
      photoUrl: input.photoUrl,
      templateId: chosenTemplate,
      status: input.status ?? 'pending',
      priority: maxPriority + 1,
      isPinned: false,
      scheduleStart: null,
      scheduleEnd: null,
      durationOverrideSec: null,
      playCount: 0,
      createdAt: new Date().toISOString(),
      approvedAt: input.status === 'approved' ? new Date().toISOString() : null,
    };

    this.db.greetings.unshift(greeting);
    this.persist();
    return greeting;
  }

  updateGreeting(
    id: string,
    patch: Partial<
      Pick<
        Greeting,
        | 'name'
        | 'message'
        | 'templateId'
        | 'status'
        | 'priority'
        | 'isPinned'
        | 'scheduleStart'
        | 'scheduleEnd'
        | 'durationOverrideSec'
      >
    >
  ): Greeting | null {
    const idx = this.db.greetings.findIndex((g) => g.id === id);
    if (idx === -1) return null;

    const existing = this.db.greetings[idx];
    const nextStatus = patch.status ?? existing.status;

    const updated: Greeting = {
      ...existing,
      ...patch,
      name:
        patch.name !== undefined
          ? patch.name.trim().slice(0, this.db.settings.moderation.maxNameLength)
          : existing.name,
      message:
        patch.message !== undefined
          ? patch.message.trim().slice(0, this.db.settings.moderation.maxMessageLength)
          : existing.message,
      approvedAt:
        nextStatus === 'approved' && existing.status !== 'approved'
          ? new Date().toISOString()
          : existing.approvedAt,
    };

    this.db.greetings[idx] = updated;
    this.persist();
    return updated;
  }

  incrementPlayCount(id: string): Greeting | null {
    const idx = this.db.greetings.findIndex((g) => g.id === id);
    if (idx === -1) return null;
    this.db.greetings[idx] = {
      ...this.db.greetings[idx],
      playCount: this.db.greetings[idx].playCount + 1,
    };
    this.persist();
    return this.db.greetings[idx];
  }

  reorderGreetings(orderedIds: string[]): Greeting[] {
    const orderMap = new Map<string, number>();
    orderedIds.forEach((id, i) => orderMap.set(id, i + 1));

    let fallback = orderedIds.length + 1;
    this.db.greetings = this.db.greetings.map((g) => ({
      ...g,
      priority: orderMap.get(g.id) ?? fallback++,
    }));
    this.persist();
    return this.getGreetings();
  }

  bulkUpdateStatus(ids: string[], status: GreetingStatus): Greeting[] {
    const idSet = new Set(ids);
    const nowIso = new Date().toISOString();
    this.db.greetings = this.db.greetings.map((g) => {
      if (!idSet.has(g.id)) return g;
      return {
        ...g,
        status,
        approvedAt: status === 'approved' && !g.approvedAt ? nowIso : g.approvedAt,
      };
    });
    this.persist();
    return this.getGreetings();
  }

  deleteGreeting(id: string): boolean {
    const existing = this.db.greetings.find((g) => g.id === id);
    if (!existing) return false;

    this.db.greetings = this.db.greetings.filter((g) => g.id !== id);
    this.persist();

    if (existing.photoUrl.startsWith('/uploads/')) {
      const filename = path.basename(existing.photoUrl);
      const filePath = path.join(this.uploadsDir, filename);
      if (fs.existsSync(filePath)) {
        try {
          fs.unlinkSync(filePath);
        } catch {
          // Ignore file removal error if already removed
        }
      }
    }
    return true;
  }

  getSettings(): AppSettings {
    return structuredClone(this.db.settings);
  }

  updateSettings(patch: Partial<AppSettings>): AppSettings {
    this.db.settings = deepMergeSettings(this.db.settings, patch);
    this.persist();
    return this.getSettings();
  }
}
