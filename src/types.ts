export type SerenaTab = 'scenes' | 'sounds' | 'favorites' | 'settings';

export type SoundId =
  | 'waves'
  | 'night_sea'
  | 'rain'
  | 'stream'
  | 'thunder'
  | 'wind'
  | 'leaves'
  | 'fire'
  | 'crickets'
  | 'cicadas'
  | 'owl'
  | 'brown_noise'
  | 'white_noise'
  | 'pink_noise'
  | 'violet_noise'
  | 'radio_static'
  | 'fan';

export type SoundCategory = 'agua' | 'tierra' | 'noche' | 'enmascarar';

export interface SoundDefinition {
  id: SoundId;
  name: string;
  description: string;
  category: SoundCategory;
  defaultVolume: number; // 0..1
}

export type SoundMix = Partial<Record<SoundId, number>>;

export interface SceneItem {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  category: 'costa' | 'campo' | 'bosque' | 'enmascarar' | 'personalizada';
  imageUrl?: string;
  gradientClass?: string;
  mix: SoundMix;
  isCustom?: boolean;
  createdAt?: string;
}

export type ThemeMode = 'auto-time' | 'auto-system' | 'dark' | 'light';

export interface SerenaConfig {
  themeMode: ThemeMode;
  darkStartHour: number; // 0..23
  darkEndHour: number; // 0..23
  masterVolume: number; // 0..1
  defaultTimerMinutes: number | null; // null = sin límite
  fadeOutSeconds: number; // 0, 15, 30, 60
  backgroundAudioEnabled: boolean;
  keepScreenAwakeHint: boolean;
}

export interface SerenaSleepStore {
  version: number;
  favoriteIds: string[];
  customScenes: SceneItem[];
  settings: SerenaConfig;
  lastSceneId: string | null;
}
