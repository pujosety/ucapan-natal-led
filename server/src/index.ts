import http from 'http';
import fs from 'fs';
import path from 'path';
import express from 'express';
import cors from 'cors';
import { AppStore } from './store';
import { RealtimeHub } from './ws';
import { createApiRouter } from './routes/api';

export interface ServerHandle {
  app: express.Express;
  server: http.Server;
  store: AppStore;
  hub: RealtimeHub;
  port: number;
  close: () => Promise<void>;
}

export function createAppServer(options?: { port?: number; dataDir?: string }): Promise<ServerHandle> {
  const requestedPort = options?.port ?? Number(process.env.PORT || 3000);
  const store = new AppStore(options?.dataDir ?? (process.env.DATA_DIR || undefined));
  const app = express();
  const server = http.createServer(app);
  const hub = new RealtimeHub(server, store);

  app.use(cors());
  app.use('/uploads', express.static(store.getUploadsDir()));

  return new Promise((resolve) => {
    server.listen(requestedPort, '0.0.0.0', () => {
      const addr = server.address();
      const actualPort = typeof addr === 'object' && addr ? addr.port : requestedPort;

      app.use('/api', createApiRouter(store, hub, actualPort));

      const candidates = [
        path.resolve(__dirname, 'dist'),
        path.resolve(process.cwd(), 'dist'),
      ];
      const distDir = candidates.find((dir) => fs.existsSync(dir));
      if (distDir) {
        app.use(express.static(distDir));
        app.get('*', (req, res, next) => {
          if (req.path.startsWith('/api') || req.path.startsWith('/uploads') || req.path.startsWith('/ws')) {
            next();
            return;
          }
          res.sendFile(path.join(distDir, 'index.html'));
        });
      }

      // Multer & API error handler
      app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
        res.status(400).json({ error: err.message || 'Terjadi kesalahan pada server.' });
      });

      resolve({
        app,
        server,
        store,
        hub,
        port: actualPort,
        close: () =>
          new Promise((resClose) => {
            hub.close();
            server.close(() => resClose());
          }),
      });
    });
  });
}

if (require.main === module) {
  createAppServer().then(({ port }) => {
    console.log(`🎄 Server Ucapan Natal LED berjalan di http://0.0.0.0:${port}`);
  });
}
