import type { SerenaSleepStore } from '../types';
import { DEFAULT_SLEEP_STORE } from '../data/sleepContent';

const STORE_KEY = 'serena.sleep.v2';

export function loadSleepStore(): SerenaSleepStore {
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (!raw) {
      window.localStorage.setItem(STORE_KEY, JSON.stringify(DEFAULT_SLEEP_STORE));
      return DEFAULT_SLEEP_STORE;
    }
    const parsed = JSON.parse(raw) as Partial<SerenaSleepStore>;
    return {
      version: 2,
      favoriteIds: Array.isArray(parsed.favoriteIds)
        ? parsed.favoriteIds
        : DEFAULT_SLEEP_STORE.favoriteIds,
      customScenes: Array.isArray(parsed.customScenes) ? parsed.customScenes : [],
      lastSceneId: typeof parsed.lastSceneId === 'string' ? parsed.lastSceneId : 'noctilucas',
      settings: {
        ...DEFAULT_SLEEP_STORE.settings,
        ...(parsed.settings ?? {}),
      },
    };
  } catch {
    return DEFAULT_SLEEP_STORE;
  }
}

export function saveSleepStore(data: SerenaSleepStore): void {
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota restrictions
  }
}

export function createCustomId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function formatRemaining(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
