import type { AppSettings, Greeting, GreetingStatus, LedCommand, LedRuntimeState } from '@shared/types';

async function jsonFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body.error) msg = body.error;
    } catch {
      // ignore
    }
    throw new Error(msg);
  }
  return res.json() as Promise<T>;
}

export const api = {
  getNetworkInfo: () => jsonFetch<{ port: number; lanIps: string[] }>('/api/network-info'),
  verifyAdminPin: (pin: string) =>
    jsonFetch<{ ok: boolean }>('/api/admin/verify-pin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin }),
    }),
  getSettings: () => jsonFetch<AppSettings>('/api/settings'),
  updateSettings: (patch: Partial<AppSettings>) =>
    jsonFetch<AppSettings>('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    }),
  uploadLogo: async (file: File) => {
    const fd = new FormData();
    fd.append('logo', file);
    return jsonFetch<{ logoUrl: string; logoMode: string; settings: AppSettings }>('/api/upload-logo', {
      method: 'POST',
      body: fd,
    });
  },
  getGreetings: (status?: GreetingStatus) =>
    jsonFetch<Greeting[]>(status ? `/api/greetings?status=${status}` : '/api/greetings'),
  submitGreeting: async (formData: FormData) =>
    jsonFetch<Greeting>('/api/greetings', {
      method: 'POST',
      body: formData,
    }),
  updateGreeting: (id: string, patch: Partial<Greeting>) =>
    jsonFetch<Greeting>(`/api/greetings/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    }),
  incrementPlayCount: (id: string) =>
    jsonFetch<Greeting>(`/api/greetings/${id}/play`, { method: 'POST' }),
  reorderGreetings: (orderedIds: string[]) =>
    jsonFetch<Greeting[]>('/api/greetings/reorder', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderedIds }),
    }),
  bulkUpdateStatus: (ids: string[], status: GreetingStatus) =>
    jsonFetch<Greeting[]>('/api/greetings/bulk-status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids, status }),
    }),
  deleteGreeting: (id: string) =>
    jsonFetch<{ ok: boolean }>(`/api/greetings/${id}`, { method: 'DELETE' }),
  sendLedCommand: (command: LedCommand) =>
    jsonFetch<{ ok: boolean; ledState: LedRuntimeState }>('/api/led/command', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(command),
    }),
  getLedState: () => jsonFetch<LedRuntimeState>('/api/led/state'),
};
