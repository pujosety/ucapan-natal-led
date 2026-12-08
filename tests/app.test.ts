import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import os from 'os';
import path from 'path';
import WebSocket from 'ws';
import { AppStore, isGreetingScheduledActive } from '../server/src/store';
import { createAppServer, type ServerHandle } from '../server/src/index';

describe('AppStore & Scheduling Logic', () => {
  let tmpDir: string;

  before(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'natal-store-'));
  });

  after(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('adds greetings as pending, applies profanity filter, and enforces schedule windows', () => {
    const store = new AppStore(tmpDir);
    const created = store.addGreeting({
      name: 'Budi',
      message: 'Selamat Natal goblok damai sejahtera!',
      photoUrl: '/uploads/sample.jpg',
      templateId: 'polaroid-snow',
    });

    assert.equal(created.status, 'pending');
    assert.equal(created.templateId, 'polaroid-snow');
    assert.ok(!created.message.toLowerCase().includes('goblok'));
    assert.equal(store.getActiveQueue().length, 0);

    const approved = store.updateGreeting(created.id, { status: 'approved' });
    assert.ok(approved);
    assert.equal(approved.status, 'approved');
    assert.equal(store.getActiveQueue().length, 1);

    // Future schedule should hide it from active queue
    const future = new Date(Date.now() + 3600_000).toISOString();
    const scheduled = store.updateGreeting(created.id, { scheduleStart: future });
    assert.ok(scheduled);
    assert.equal(isGreetingScheduledActive(scheduled, new Date()), false);
    assert.equal(store.getActiveQueue().length, 0);

    // Past schedule window should also hide it
    const pastStart = new Date(Date.now() - 7200_000).toISOString();
    const pastEnd = new Date(Date.now() - 3600_000).toISOString();
    const expired = store.updateGreeting(created.id, {
      scheduleStart: pastStart,
      scheduleEnd: pastEnd,
    });
    assert.ok(expired);
    assert.equal(isGreetingScheduledActive(expired, new Date()), false);
  });

  it('supports pinning and priority ordering', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'natal-order-'));
    const store = new AppStore(dir);
    const g1 = store.addGreeting({ name: 'Satu', message: 'Halo 1', photoUrl: '/uploads/1.jpg', status: 'approved' });
    const g2 = store.addGreeting({ name: 'Dua', message: 'Halo 2', photoUrl: '/uploads/2.jpg', status: 'approved' });

    store.reorderGreetings([g2.id, g1.id]);
    let q = store.getActiveQueue();
    assert.equal(q[0].id, g2.id);

    store.updateGreeting(g1.id, { isPinned: true });
    q = store.getActiveQueue();
    assert.equal(q[0].id, g1.id);

    fs.rmSync(dir, { recursive: true, force: true });
  });
});

describe('HTTP API + WebSocket Real-Time Integration', () => {
  let tmpDir: string;
  let handle: ServerHandle;
  let baseUrl: string;

  before(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'natal-int-'));
    handle = await createAppServer({ port: 0, dataDir: tmpDir });
    baseUrl = `http://127.0.0.1:${handle.port}`;
  });

  after(async () => {
    await handle.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('handles full flow: guest upload -> moderation approve -> settings -> WS LED command', async () => {
    // Connect a simulated LED display over WebSocket
    const wsMessages: Array<{ type: string; [k: string]: unknown }> = [];
    const ws = new WebSocket(`ws://127.0.0.1:${handle.port}/ws`);

    await new Promise<void>((resolve) => {
      ws.on('open', () => {
        ws.send(JSON.stringify({ type: 'REGISTER_CLIENT', role: 'led' }));
        resolve();
      });
    });

    ws.on('message', (data) => {
      wsMessages.push(JSON.parse(data.toString()));
    });

    // 1. Guest submits greeting with photo
    const fd = new FormData();
    fd.append('name', 'Keluarga Andi');
    fd.append('message', 'Merry Christmas semua!');
    fd.append('templateId', 'glass-card');
    fd.append('photo', new Blob([Buffer.from([0xff, 0xd8, 0xff, 0xd9])], { type: 'image/jpeg' }), 'selfie.jpg');

    const submitRes = await fetch(`${baseUrl}/api/greetings`, { method: 'POST', body: fd });
    assert.equal(submitRes.status, 201);
    const created = (await submitRes.json()) as { id: string; status: string; photoUrl: string };
    assert.equal(created.status, 'pending');
    assert.ok(created.photoUrl.startsWith('/uploads/'));

    // Active queue must still be empty before admin approval
    const activeBefore = await (await fetch(`${baseUrl}/api/greetings?activeOnly=true`)).json();
    assert.equal(activeBefore.length, 0);

    // 2. Admin approves greeting
    const patchRes = await fetch(`${baseUrl}/api/greetings/${created.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'approved' }),
    });
    assert.equal(patchRes.status, 200);

    const activeAfter = await (await fetch(`${baseUrl}/api/greetings?activeOnly=true`)).json();
    assert.equal(activeAfter.length, 1);

    // 3. Admin updates theme & slide duration
    const settingsRes = await fetch(`${baseUrl}/api/settings`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        playback: { slideDurationSec: 18 },
        theme: { themeId: 'winter-frost' },
        moderation: { adminPin: '1225' },
      }),
    });
    assert.equal(settingsRes.status, 200);
    const updatedSettings = await settingsRes.json();
    assert.equal(updatedSettings.playback.slideDurationSec, 18);
    assert.equal(updatedSettings.theme.themeId, 'winter-frost');

    // Verify Admin PIN check
    const badPin = await fetch(`${baseUrl}/api/admin/verify-pin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin: '0000' }),
    });
    assert.equal(badPin.status, 401);

    const goodPin = await fetch(`${baseUrl}/api/admin/verify-pin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin: '1225' }),
    });
    assert.equal(goodPin.status, 200);

    // 4. Send LED command FORCE_IDLE and PUSH_NOW
    const cmdRes = await fetch(`${baseUrl}/api/led/command`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'FORCE_IDLE' }),
    });
    assert.equal(cmdRes.status, 200);
    const cmdJson = await cmdRes.json();
    assert.equal(cmdJson.ledState.forceIdle, true);

    // Wait briefly for WS frames
    await new Promise((r) => setTimeout(r, 100));
    assert.ok(wsMessages.some((m) => m.type === 'SETTINGS_UPDATED'));
    assert.ok(wsMessages.some((m) => m.type === 'LED_COMMAND'));

    ws.close();
  });
});
