export type TemplateId =
  | 'classic-ornament'
  | 'polaroid-snow'
  | 'split-editorial'
  | 'glass-card'
  | 'winter-postcard'
  | 'spotlight-stage';

export type ThemeId =
  | 'classic-red-gold'
  | 'winter-frost'
  | 'midnight-emerald'
  | 'minimalist-ivory'
  | 'festive-neon';

export type GreetingStatus = 'pending' | 'approved' | 'rejected' | 'archived';

export type ParticleEffect = 'snow' | 'bokeh' | 'sparkles' | 'none';
export type ParticleIntensity = 'low' | 'medium' | 'high';
export type TransitionType = 'fade' | 'slide' | 'zoom' | 'flip';
export type LoopMode = 'continuous-loop' | 'play-once-then-idle';
export type SortOrder = 'manual-priority' | 'newest-first' | 'fifo' | 'shuffle';
export type LogoMode = 'default-emblem' | 'extruded-2d' | 'glb-3d';
export type LogoSpinStyle = 'continuous-360' | 'swivel-pendulum';
export type QrCorner = 'bottom-left' | 'bottom-right' | 'top-left' | 'top-right';
export type LedAspectRatio = 'fullscreen' | '16:9' | '16:10' | '21:9' | '32:9';

export interface Greeting {
  id: string;
  name: string;
  message: string;
  photoUrl: string;
  templateId: TemplateId;
  status: GreetingStatus;
  priority: number;
  isPinned: boolean;
  scheduleStart: string | null;
  scheduleEnd: string | null;
  durationOverrideSec: number | null;
  playCount: number;
  createdAt: string;
  approvedAt: string | null;
}

export interface BrandingSettings {
  eventTitle: string;
  eventSubtitle: string;
  logoUrl: string | null;
  logoMode: LogoMode;
  logoSpinStyle: LogoSpinStyle;
  logoSpinSpeedSec: number;
  logoDepthPx: number;
  ctaTitle: string;
  ctaSubtitle: string;
  qrBadgeText: string;
  qrBaseUrl: string;
  footerNote: string;
}

export interface ThemeSettings {
  themeId: ThemeId;
  particleEffect: ParticleEffect;
  particleIntensity: ParticleIntensity;
  customPrimaryColor: string | null;
  customAccentColor: string | null;
}

export interface PlaybackSettings {
  slideDurationSec: number;
  transitionType: TransitionType;
  loopMode: LoopMode;
  interludeEveryN: number;
  interludeDurationSec: number;
  sortOrder: SortOrder;
  showProgressBar: boolean;
}

export interface LedDisplaySettings {
  qrSizePx: number;
  qrCorner: QrCorner;
  aspectRatio: LedAspectRatio;
  safePaddingPx: number;
  showHeaderBadge: boolean;
}

export interface ModerationSettings {
  maxNameLength: number;
  maxMessageLength: number;
  allowGuestTemplateSelect: boolean;
  enabledTemplates: TemplateId[];
  defaultTemplateId: TemplateId;
  profanityFilterEnabled: boolean;
  adminPin: string;
}

export interface AppSettings {
  branding: BrandingSettings;
  theme: ThemeSettings;
  playback: PlaybackSettings;
  ledDisplay: LedDisplaySettings;
  moderation: ModerationSettings;
}

export interface LedRuntimeState {
  isPaused: boolean;
  forceIdle: boolean;
  emergencyHidden: boolean;
  currentGreetingId: string | null;
  currentMode: 'idle' | 'greeting' | 'interlude';
  remainingSec: number;
  connectedDisplays: number;
  updatedAt: string;
}

export type LedCommand =
  | {
      type:
        | 'NEXT'
        | 'PREV'
        | 'PAUSE'
        | 'RESUME'
        | 'FORCE_IDLE'
        | 'RESUME_ROTATION'
        | 'EMERGENCY_HIDE'
        | 'EMERGENCY_CLEAR'
        | 'RELOAD_DISPLAY';
    }
  | { type: 'PUSH_NOW'; greetingId: string };

export type WsServerMessage =
  | { type: 'SYNC_STATE'; greetings: Greeting[]; settings: AppSettings; ledState: LedRuntimeState }
  | { type: 'GREETINGS_UPDATED'; greetings: Greeting[] }
  | { type: 'SETTINGS_UPDATED'; settings: AppSettings }
  | { type: 'LED_STATE_UPDATED'; ledState: LedRuntimeState }
  | { type: 'LED_COMMAND'; command: LedCommand };

export type WsClientMessage =
  | { type: 'REGISTER_CLIENT'; role: 'led' | 'admin' }
  | { type: 'REPORT_LED_TELEMETRY'; currentGreetingId: string | null; currentMode: 'idle' | 'greeting' | 'interlude'; remainingSec: number }
  | { type: 'PING' };

export interface TemplateMeta {
  id: TemplateId;
  name: string;
  description: string;
  badge: string;
  accentHint: string;
}
