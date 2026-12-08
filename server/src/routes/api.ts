import os from 'os';
import path from 'path';
import crypto from 'crypto';
import express, { Router } from 'express';
import multer from 'multer';
import type { AppStore } from '../store';
import type { RealtimeHub } from '../ws';
import type { GreetingStatus, LedCommand, TemplateId } from '../../../shared/types';

function getLanAddresses(): string[] {
  const nets = os.networkInterfaces();
  const addresses: string[] = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] ?? []) {
      if (net.family === 'IPv4' && !net.internal) {
        addresses.push(net.address);
      }
    }
  }
  return addresses;
}

export function createApiRouter(store: AppStore, hub: RealtimeHub, port: number): Router {
  const router = Router();

  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, store.getUploadsDir()),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase() || '.jpg';
      cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`);
    },
  });

  const photoUpload = multer({
    storage,
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      const allowed = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
      const ext = path.extname(file.originalname || '').toLowerCase();
      if (file.mimetype.startsWith('image/') || allowed.includes(ext)) {
        cb(null, true);
      } else {
        cb(new Error('Format foto harus berupa gambar (JPG, PNG, WebP).'));
      }
    },
  });

  const logoUpload = multer({
    storage,
    limits: { fileSize: 20 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      const allowed = ['.jpg', '.jpeg', '.png', '.webp', '.svg', '.glb', '.gltf'];
      const ext = path.extname(file.originalname || '').toLowerCase();
      if (file.mimetype.startsWith('image/') || allowed.includes(ext)) {
        cb(null, true);
      } else {
        cb(new Error('Format logo harus PNG, SVG, JPG, WebP, atau model 3D GLB/GLTF.'));
      }
    },
  });

  router.get('/health', (_req, res) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  router.get('/network-info', (_req, res) => {
    res.json({
      port,
      lanIps: getLanAddresses(),
    });
  });

  router.post('/admin/verify-pin', express.json(), (req, res) => {
    const pin = String(req.body?.pin ?? '');
    const requiredPin = store.getSettings().moderation.adminPin;
    if (!requiredPin || pin === requiredPin) {
      res.json({ ok: true });
      return;
    }
    res.status(401).json({ ok: false, error: 'PIN Admin tidak sesuai.' });
  });

  router.get('/settings', (_req, res) => {
    res.json(store.getSettings());
  });

  router.put('/settings', express.json(), (req, res) => {
    const updated = store.updateSettings(req.body ?? {});
    hub.broadcastSettings(updated);
    res.json(updated);
  });

  router.post('/upload-logo', logoUpload.single('logo'), (req, res) => {
    if (!req.file) {
      res.status(400).json({ error: 'File logo belum dipilih.' });
      return;
    }
    const ext = path.extname(req.file.originalname || '').toLowerCase();
    const logoUrl = `/uploads/${req.file.filename}`;
    const isGlb = ext === '.glb' || ext === '.gltf';

    const current = store.getSettings();
    const updated = store.updateSettings({
      branding: {
        ...current.branding,
        logoUrl,
        logoMode: isGlb ? 'glb-3d' : 'extruded-2d',
      },
    });
    hub.broadcastSettings(updated);
    res.json({ logoUrl, logoMode: updated.branding.logoMode, settings: updated });
  });

  router.get('/greetings', (req, res) => {
    const status = req.query.status as GreetingStatus | undefined;
    const activeOnly = req.query.activeOnly === 'true';

    if (activeOnly) {
      res.json(store.getActiveQueue());
      return;
    }

    const list = store.getGreetings();
    res.json(status ? list.filter((g) => g.status === status) : list);
  });

  router.post('/greetings', photoUpload.single('photo'), (req, res) => {
    const name = String(req.body?.name ?? '').trim();
    const message = String(req.body?.message ?? '').trim();
    const templateId = req.body?.templateId as TemplateId | undefined;

    if (!name) {
      res.status(400).json({ error: 'Nama wajib diisi.' });
      return;
    }
    if (!message) {
      res.status(400).json({ error: 'Ucapan Natal wajib diisi.' });
      return;
    }
    if (!req.file) {
      res.status(400).json({ error: 'Foto wajib diunggah.' });
      return;
    }

    const photoUrl = `/uploads/${req.file.filename}`;
    const greeting = store.addGreeting({
      name,
      message,
      photoUrl,
      templateId,
      status: 'pending',
    });

    hub.broadcastGreetings(store.getGreetings());
    res.status(201).json(greeting);
  });

  router.patch('/greetings/:id', express.json(), (req, res) => {
    const updated = store.updateGreeting(req.params.id, req.body ?? {});
    if (!updated) {
      res.status(404).json({ error: 'Ucapan tidak ditemukan.' });
      return;
    }
    hub.broadcastGreetings(store.getGreetings());
    res.json(updated);
  });

  router.post('/greetings/:id/play', (req, res) => {
    const updated = store.incrementPlayCount(req.params.id);
    if (!updated) {
      res.status(404).json({ error: 'Ucapan tidak ditemukan.' });
      return;
    }
    hub.broadcastGreetings(store.getGreetings());
    res.json(updated);
  });

  router.post('/greetings/reorder', express.json(), (req, res) => {
    const orderedIds = Array.isArray(req.body?.orderedIds) ? (req.body.orderedIds as string[]) : [];
    const list = store.reorderGreetings(orderedIds);
    hub.broadcastGreetings(list);
    res.json(list);
  });

  router.post('/greetings/bulk-status', express.json(), (req, res) => {
    const ids = Array.isArray(req.body?.ids) ? (req.body.ids as string[]) : [];
    const status = req.body?.status as GreetingStatus;
    if (!['pending', 'approved', 'rejected', 'archived'].includes(status)) {
      res.status(400).json({ error: 'Status tidak valid.' });
      return;
    }
    const list = store.bulkUpdateStatus(ids, status);
    hub.broadcastGreetings(list);
    res.json(list);
  });

  router.delete('/greetings/:id', (req, res) => {
    const deleted = store.deleteGreeting(req.params.id);
    if (!deleted) {
      res.status(404).json({ error: 'Ucapan tidak ditemukan.' });
      return;
    }
    hub.broadcastGreetings(store.getGreetings());
    res.json({ ok: true });
  });

  router.get('/led/state', (_req, res) => {
    res.json(hub.getLedState());
  });

  router.post('/led/command', express.json(), (req, res) => {
    const command = req.body as LedCommand;
    if (!command || typeof command.type !== 'string') {
      res.status(400).json({ error: 'Perintah LED tidak valid.' });
      return;
    }
    if (command.type === 'PUSH_NOW') {
      hub.dispatchLedCommand({ type: 'RESUME_ROTATION' });
    }
    hub.dispatchLedCommand(command);
    res.json({ ok: true, ledState: hub.getLedState() });
  });

  return router;
}
