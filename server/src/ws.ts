import type { Server as HttpServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import type {
  AppSettings,
  Greeting,
  LedCommand,
  LedRuntimeState,
  WsClientMessage,
  WsServerMessage,
} from '../../shared/types';
import type { AppStore } from './store';

interface TrackedClient {
  ws: WebSocket;
  role: 'led' | 'admin' | 'unknown';
}

export class RealtimeHub {
  private wss: WebSocketServer;
  private clients = new Set<TrackedClient>();
  private ledState: LedRuntimeState = {
    isPaused: false,
    forceIdle: false,
    emergencyHidden: false,
    currentGreetingId: null,
    currentMode: 'idle',
    remainingSec: 0,
    connectedDisplays: 0,
    updatedAt: new Date().toISOString(),
  };

  constructor(httpServer: HttpServer, private store: AppStore) {
    this.wss = new WebSocketServer({ server: httpServer, path: '/ws' });
    this.wss.on('connection', (ws) => this.handleConnection(ws));
  }

  private handleConnection(ws: WebSocket) {
    const client: TrackedClient = { ws, role: 'unknown' };
    this.clients.add(client);

    this.sendTo(ws, {
      type: 'SYNC_STATE',
      greetings: this.store.getGreetings(),
      settings: this.store.getSettings(),
      ledState: this.getLedState(),
    });

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as WsClientMessage;
        if (msg.type === 'REGISTER_CLIENT') {
          client.role = msg.role;
          this.refreshDisplayCount();
        } else if (msg.type === 'REPORT_LED_TELEMETRY') {
          this.ledState = {
            ...this.ledState,
            currentGreetingId: msg.currentGreetingId,
            currentMode: msg.currentMode,
            remainingSec: msg.remainingSec,
            updatedAt: new Date().toISOString(),
          };
          this.broadcast({ type: 'LED_STATE_UPDATED', ledState: this.getLedState() });
        }
      } catch {
        // Ignore malformed messages
      }
    });

    ws.on('close', () => {
      this.clients.delete(client);
      this.refreshDisplayCount();
    });
  }

  private refreshDisplayCount() {
    let count = 0;
    for (const c of this.clients) {
      if (c.role === 'led' && c.ws.readyState === WebSocket.OPEN) {
        count++;
      }
    }
    if (count !== this.ledState.connectedDisplays) {
      this.ledState = {
        ...this.ledState,
        connectedDisplays: count,
        updatedAt: new Date().toISOString(),
      };
      this.broadcast({ type: 'LED_STATE_UPDATED', ledState: this.getLedState() });
    }
  }

  getLedState(): LedRuntimeState {
    return { ...this.ledState };
  }

  private sendTo(ws: WebSocket, payload: WsServerMessage) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }

  private broadcast(payload: WsServerMessage) {
    const json = JSON.stringify(payload);
    for (const client of this.clients) {
      if (client.ws.readyState === WebSocket.OPEN) {
        client.ws.send(json);
      }
    }
  }

  broadcastGreetings(greetings: Greeting[]) {
    this.broadcast({ type: 'GREETINGS_UPDATED', greetings });
  }

  broadcastSettings(settings: AppSettings) {
    this.broadcast({ type: 'SETTINGS_UPDATED', settings });
  }

  dispatchLedCommand(command: LedCommand) {
    switch (command.type) {
      case 'PAUSE':
        this.ledState.isPaused = true;
        break;
      case 'RESUME':
        this.ledState.isPaused = false;
        break;
      case 'FORCE_IDLE':
        this.ledState.forceIdle = true;
        break;
      case 'RESUME_ROTATION':
        this.ledState.forceIdle = false;
        this.ledState.emergencyHidden = false;
        break;
      case 'EMERGENCY_HIDE':
        this.ledState.emergencyHidden = true;
        break;
      case 'EMERGENCY_CLEAR':
        this.ledState.emergencyHidden = false;
        break;
      default:
        break;
    }

    this.ledState.updatedAt = new Date().toISOString();
    this.broadcast({ type: 'LED_STATE_UPDATED', ledState: this.getLedState() });
    this.broadcast({ type: 'LED_COMMAND', command });
  }

  close() {
    this.wss.close();
  }
}
