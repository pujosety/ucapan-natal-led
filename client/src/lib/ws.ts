import { useEffect, useRef, useState } from 'react';
import { DEFAULT_SETTINGS } from '@shared/defaults';
import type {
  AppSettings,
  Greeting,
  LedCommand,
  LedRuntimeState,
  WsClientMessage,
  WsServerMessage,
} from '@shared/types';
import { api } from './api';

const INITIAL_LED_STATE: LedRuntimeState = {
  isPaused: false,
  forceIdle: false,
  emergencyHidden: false,
  currentGreetingId: null,
  currentMode: 'idle',
  remainingSec: 0,
  connectedDisplays: 0,
  updatedAt: new Date().toISOString(),
};

export function useRealtimeState(
  role: 'led' | 'admin' | 'guest',
  onCommand?: (cmd: LedCommand) => void
) {
  const [greetings, setGreetings] = useState<Greeting[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [ledState, setLedState] = useState<LedRuntimeState>(INITIAL_LED_STATE);
  const [connected, setConnected] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const onCommandRef = useRef(onCommand);
  onCommandRef.current = onCommand;

  useEffect(() => {
    let active = true;

    // Initial HTTP fetch so UI is populated immediately even before WS finishes handshake
    Promise.all([api.getSettings(), api.getGreetings()])
      .then(([s, g]) => {
        if (!active) return;
        setSettings(s);
        setGreetings(g);
        setLoaded(true);
      })
      .catch(() => {
        if (active) setLoaded(true);
      });

    if (role === 'guest') {
      return () => {
        active = false;
      };
    }

    let retryTimer: ReturnType<typeof setTimeout> | null = null;

    const connect = () => {
      if (!active) return;
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = () => {
        if (!active) return;
        setConnected(true);
        const reg: WsClientMessage = { type: 'REGISTER_CLIENT', role };
        ws.send(JSON.stringify(reg));
      };

      ws.onmessage = (evt) => {
        if (!active) return;
        try {
          const msg = JSON.parse(evt.data) as WsServerMessage;
          if (msg.type === 'SYNC_STATE') {
            setGreetings(msg.greetings);
            setSettings(msg.settings);
            setLedState(msg.ledState);
            setLoaded(true);
          } else if (msg.type === 'GREETINGS_UPDATED') {
            setGreetings(msg.greetings);
          } else if (msg.type === 'SETTINGS_UPDATED') {
            setSettings(msg.settings);
          } else if (msg.type === 'LED_STATE_UPDATED') {
            setLedState(msg.ledState);
          } else if (msg.type === 'LED_COMMAND') {
            onCommandRef.current?.(msg.command);
          }
        } catch {
          // ignore malformed frames
        }
      };

      ws.onclose = () => {
        if (!active) return;
        setConnected(false);
        wsRef.current = null;
        retryTimer = setTimeout(connect, 1800);
      };
    };

    connect();

    return () => {
      active = false;
      if (retryTimer) clearTimeout(retryTimer);
      wsRef.current?.close();
    };
  }, [role]);

  // HTTP polling fallback when WebSocket is disconnected (e.g. serverless/Edge proxies)
  useEffect(() => {
    if (role === 'guest' || connected) return;
    const pollTimer = setInterval(() => {
      Promise.all([api.getSettings(), api.getGreetings(), api.getLedState()])
        .then(([s, g, l]) => {
          setSettings(s);
          setGreetings(g);
          setLedState(l);
        })
        .catch(() => {});
    }, 3000);
    return () => clearInterval(pollTimer);
  }, [role, connected]);

  const reportLedTelemetry = (
    currentGreetingId: string | null,
    currentMode: 'idle' | 'greeting' | 'interlude',
    remainingSec: number
  ) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      const msg: WsClientMessage = {
        type: 'REPORT_LED_TELEMETRY',
        currentGreetingId,
        currentMode,
        remainingSec,
      };
      ws.send(JSON.stringify(msg));
    }
  };

  return {
    greetings,
    setGreetings,
    settings,
    setSettings,
    ledState,
    connected,
    loaded,
    reportLedTelemetry,
  };
}
