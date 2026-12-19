import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Compass, Sliders, Heart, Settings, Clock, Play, Pause } from 'lucide-react';
import type {
  SceneItem,
  SerenaConfig,
  SerenaSleepStore,
  SerenaTab,
  SoundId,
  SoundMix,
} from './types';
import { BUILTIN_SCENES, DEFAULT_SLEEP_STORE, SOUND_LIBRARY } from './data/sleepContent';
import {
  createCustomId,
  formatRemaining,
  loadSleepStore,
  saveSleepStore,
} from './lib/sleepStorage';
import { soundEngine } from './lib/soundEngine';
import { ScenesView } from './components/ScenesView';
import { SoundsMixerView } from './components/SoundsMixerView';
import { FavoritesView } from './components/FavoritesView';
import { SleepSettingsView } from './components/SleepSettingsView';
import { TimerSheet } from './components/TimerSheet';
import { PlayerBar } from './components/PlayerBar';

const NAV_TABS: { id: SerenaTab; label: string; icon: typeof Compass }[] = [
  { id: 'scenes', label: 'Escenas', icon: Compass },
  { id: 'sounds', label: 'Sonidos', icon: Sliders },
  { id: 'favorites', label: 'Favoritos', icon: Heart },
  { id: 'settings', label: 'Config', icon: Settings },
];

function shouldUseDark(config: SerenaConfig): boolean {
  if (config.themeMode === 'dark') return true;
  if (config.themeMode === 'light') return false;
  if (config.themeMode === 'auto-system') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  const hour = new Date().getHours();
  if (config.darkStartHour > config.darkEndHour) {
    return hour >= config.darkStartHour || hour < config.darkEndHour;
  }
  return hour >= config.darkStartHour && hour < config.darkEndHour;
}

export default function App() {
  const [store, setStore] = useState<SerenaSleepStore>(() => loadSleepStore());
  const [tab, setTab] = useState<SerenaTab>('scenes');
  const [timerOpen, setTimerOpen] = useState(false);

  const allScenes = useMemo(
    () => [...store.customScenes, ...BUILTIN_SCENES],
    [store.customScenes]
  );

  const initialScene = useMemo(
    () => allScenes.find((s) => s.id === store.lastSceneId) ?? BUILTIN_SCENES[0],
    // Only evaluate once on mount for starting mix
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const [activeSceneId, setActiveSceneId] = useState<string | null>(initialScene.id);
  const [activeMix, setActiveMix] = useState<SoundMix>({ ...initialScene.mix });
  const [isPlaying, setIsPlaying] = useState(false);
  const [timerRemainingSec, setTimerRemainingSec] = useState<number | null>(null);
  const timerIntervalRef = useRef<number | null>(null);
  const timerEndAtRef = useRef<number | null>(null);

  const activeScene = useMemo(
    () => allScenes.find((s) => s.id === activeSceneId) ?? null,
    [activeSceneId, allScenes]
  );

  const activeLayerCount = useMemo(
    () => Object.values(activeMix).filter((v) => (v ?? 0) > 0.001).length,
    [activeMix]
  );

  // Persist local store
  useEffect(() => {
    saveSleepStore(store);
  }, [store]);

  // Automatic dark mode handling (by hour, system preference, or manual)
  useEffect(() => {
    const apply = () => {
      document.documentElement.classList.toggle('dark', shouldUseDark(store.settings));
    };
    apply();

    const interval = window.setInterval(apply, 60_000);
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    media.addEventListener('change', apply);

    return () => {
      window.clearInterval(interval);
      media.removeEventListener('change', apply);
    };
  }, [store.settings]);

  // Keep master volume & background audio flag synced with engine
  useEffect(() => {
    soundEngine.setMasterVolume(store.settings.masterVolume);
  }, [store.settings.masterVolume]);

  useEffect(() => {
    soundEngine.setBackgroundEnabled(store.settings.backgroundAudioEnabled);
  }, [store.settings.backgroundAudioEnabled]);

  // Sync active mix & play state to Web Audio engine
  useEffect(() => {
    soundEngine.syncMix(activeMix, isPlaying);
  }, [activeMix, isPlaying]);

  // Stop audio on unmount
  useEffect(() => {
    return () => {
      soundEngine.stopAll();
    };
  }, []);

  // Media Session API for lock-screen & background playback controls
  useEffect(() => {
    soundEngine.updateMediaSession(
      activeScene?.name ?? 'Mezcla personalizada',
      'Sonidos de la naturaleza para dormir',
      activeScene?.imageUrl,
      isPlaying,
      {
        onPlay: () => setIsPlaying(true),
        onPause: () => setIsPlaying(false),
        onStop: () => {
          setIsPlaying(false);
          setTimerRemainingSec(null);
        },
      }
    );
  }, [activeScene, isPlaying]);

  // Wall-clock sleep timer countdown so screen-lock throttling never causes drift
  useEffect(() => {
    if (!isPlaying || timerRemainingSec === null) {
      if (timerIntervalRef.current !== null) {
        window.clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
      if (!isPlaying) {
        timerEndAtRef.current = null;
      }
      soundEngine.setFadeMultiplier(1);
      return;
    }

    if (timerEndAtRef.current === null) {
      timerEndAtRef.current = Date.now() + timerRemainingSec * 1000;
    }

    const syncClock = () => {
      if (timerEndAtRef.current === null) return;
      const next = Math.max(0, Math.round((timerEndAtRef.current - Date.now()) / 1000));
      const fadeSec = store.settings.fadeOutSeconds;

      if (next <= 0) {
        timerEndAtRef.current = null;
        setIsPlaying(false);
        setTimerRemainingSec(null);
        soundEngine.setFadeMultiplier(1);
        return;
      }

      if (fadeSec > 0 && next <= fadeSec) {
        soundEngine.setFadeMultiplier(Math.max(0.02, next / fadeSec));
      } else {
        soundEngine.setFadeMultiplier(1);
      }

      setTimerRemainingSec(next);
    };

    syncClock();
    timerIntervalRef.current = window.setInterval(syncClock, 1000);
    document.addEventListener('visibilitychange', syncClock);

    return () => {
      if (timerIntervalRef.current !== null) {
        window.clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
      document.removeEventListener('visibilitychange', syncClock);
    };
  }, [isPlaying, store.settings.fadeOutSeconds, timerRemainingSec !== null]);

  const handleTogglePlay = useCallback(() => {
    setIsPlaying((prev) => {
      const next = !prev;
      if (next) {
        soundEngine.unlockFromUserGesture();
        soundEngine.setFadeMultiplier(1);
        if (timerRemainingSec === null && store.settings.defaultTimerMinutes !== null) {
          timerEndAtRef.current = Date.now() + store.settings.defaultTimerMinutes * 60 * 1000;
          setTimerRemainingSec(store.settings.defaultTimerMinutes * 60);
        }
      } else {
        timerEndAtRef.current = null;
      }
      return next;
    });
  }, [store.settings.defaultTimerMinutes, timerRemainingSec]);

  const handleSelectScene = useCallback(
    (scene: SceneItem, autoPlay = true) => {
      if (scene.id === activeSceneId && autoPlay) {
        handleTogglePlay();
        return;
      }
      setActiveSceneId(scene.id);
      setActiveMix({ ...scene.mix });
      setStore((prev) => ({ ...prev, lastSceneId: scene.id }));
      soundEngine.setFadeMultiplier(1);

      if (autoPlay) {
        soundEngine.unlockFromUserGesture();
        setIsPlaying(true);
        if (timerRemainingSec === null && store.settings.defaultTimerMinutes !== null) {
          timerEndAtRef.current = Date.now() + store.settings.defaultTimerMinutes * 60 * 1000;
          setTimerRemainingSec(store.settings.defaultTimerMinutes * 60);
        }
      }
    },
    [activeSceneId, handleTogglePlay, store.settings.defaultTimerMinutes, timerRemainingSec]
  );

  const handleToggleSound = useCallback(
    (id: SoundId) => {
      setActiveMix((prev) => {
        const current = prev[id] ?? 0;
        const next = { ...prev };
        if (current > 0.001) {
          delete next[id];
        } else {
          const def = SOUND_LIBRARY.find((s) => s.id === id);
          next[id] = def?.defaultVolume ?? 0.5;
          if (!isPlaying) {
            soundEngine.unlockFromUserGesture();
            setIsPlaying(true);
            if (timerRemainingSec === null && store.settings.defaultTimerMinutes !== null) {
              timerEndAtRef.current = Date.now() + store.settings.defaultTimerMinutes * 60 * 1000;
              setTimerRemainingSec(store.settings.defaultTimerMinutes * 60);
            }
          }
        }
        return next;
      });
    },
    [isPlaying, store.settings.defaultTimerMinutes, timerRemainingSec]
  );

  const handleChangeSoundVolume = useCallback((id: SoundId, volume: number) => {
    setActiveMix((prev) => {
      const next = { ...prev };
      if (volume <= 0.001) {
        delete next[id];
      } else {
        next[id] = volume;
      }
      return next;
    });
  }, []);

  const handleClearMix = useCallback(() => {
    setActiveMix({});
    setIsPlaying(false);
  }, []);

  const handleToggleFavorite = useCallback((sceneId: string) => {
    setStore((prev) => {
      const exists = prev.favoriteIds.includes(sceneId);
      return {
        ...prev,
        favoriteIds: exists
          ? prev.favoriteIds.filter((id) => id !== sceneId)
          : [sceneId, ...prev.favoriteIds],
      };
    });
  }, []);

  const handleSaveAsScene = useCallback(
    (name: string, subtitle: string) => {
      const newId = createCustomId('custom');
      const newScene: SceneItem = {
        id: newId,
        name,
        subtitle,
        description: 'Escena creada a partir de tu mezcla personalizada de sonidos naturales.',
        category: 'personalizada',
        gradientClass: 'from-[#0d1c26] via-[#17333d] to-[#0a141c]',
        mix: { ...activeMix },
        isCustom: true,
        createdAt: new Date().toISOString(),
      };
      setStore((prev) => ({
        ...prev,
        customScenes: [newScene, ...prev.customScenes],
        favoriteIds: [newId, ...prev.favoriteIds],
        lastSceneId: newId,
      }));
      setActiveSceneId(newId);
    },
    [activeMix]
  );

  const handleDeleteCustomScene = useCallback((sceneId: string) => {
    setStore((prev) => ({
      ...prev,
      customScenes: prev.customScenes.filter((s) => s.id !== sceneId),
      favoriteIds: prev.favoriteIds.filter((id) => id !== sceneId),
    }));
  }, []);

  const handleUpdateConfig = useCallback((patch: Partial<SerenaConfig>) => {
    setStore((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...patch,
      },
    }));
  }, []);

  const handleSelectTimerMinutes = useCallback((minutes: number | null) => {
    if (minutes === null) {
      timerEndAtRef.current = null;
      setTimerRemainingSec(null);
    } else {
      timerEndAtRef.current = Date.now() + minutes * 60 * 1000;
      setTimerRemainingSec(minutes * 60);
    }
    soundEngine.setFadeMultiplier(1);
  }, []);

  const handleNavigate = useCallback((nextTab: SerenaTab) => {
    setTab(nextTab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const favoriteScenes = useMemo(
    () => allScenes.filter((s) => store.favoriteIds.includes(s.id)),
    [allScenes, store.favoriteIds]
  );

  return (
    <div className="min-h-screen flex flex-col bg-[var(--canvas)] text-[var(--ink)]">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 h-[52px] md:h-[68px] bg-[var(--canvas)]/92 backdrop-blur-md border-b border-[var(--hairline)]">
        <div className="max-w-7xl mx-auto h-full px-5 sm:px-8 flex items-center justify-between gap-8">
          {/* Zone 1: Single wordmark */}
          <button
            type="button"
            onClick={() => handleNavigate('scenes')}
            className="font-display text-2xl font-medium tracking-tight text-[var(--ink)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Serena
          </button>

          {/* Zone 2: Desktop single-line nav links */}
          <nav aria-label="Navegación principal" className="hidden md:flex items-center gap-7">
            {NAV_TABS.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`py-2 text-sm whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                    active
                      ? 'text-[var(--ink)] font-medium border-[var(--accent)]'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink)] border-transparent'
                  }`}
                >
                  {item.id === 'settings' ? 'Configuración' : item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action (Timer / countdown) */}
          <button
            type="button"
            onClick={() => setTimerOpen(true)}
            className="min-h-[38px] md:min-h-[42px] px-4 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer font-mono tabular-nums"
          >
            <Clock className="w-3.5 h-3.5" strokeWidth={2} />
            <span>
              {timerRemainingSec !== null
                ? formatRemaining(timerRemainingSec)
                : 'Temporizador'}
            </span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-5 sm:px-8 py-6 md:py-10 pb-24 md:pb-12">
        {/* Compact inline playback strip on mobile when away from Scenes */}
        {tab !== 'scenes' && activeScene && (
          <div className="md:hidden mb-6 rounded-2xl border border-[var(--hairline)] bg-[var(--surface)] px-4 py-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-medium text-[var(--ink)] truncate">{activeScene.name}</p>
              <p className="text-xs text-[var(--ink-muted)] tabular-nums">
                {isPlaying ? 'Sonando' : 'En pausa'} · {activeLayerCount}{' '}
                {activeLayerCount === 1 ? 'sonido' : 'sonidos'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleTogglePlay}
              aria-label={isPlaying ? 'Pausar' : 'Reproducir'}
              className="min-h-[44px] min-w-[44px] rounded-full bg-[var(--accent)] text-[var(--accent-ink)] flex items-center justify-center shrink-0 cursor-pointer"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
            </button>
          </div>
        )}

        {tab === 'scenes' && (
          <ScenesView
            scenes={allScenes}
            activeSceneId={activeSceneId}
            isPlaying={isPlaying}
            favoriteIds={store.favoriteIds}
            timerRemainingSec={timerRemainingSec}
            activeMixCount={activeLayerCount}
            onSelectScene={handleSelectScene}
            onTogglePlay={handleTogglePlay}
            onToggleFavorite={handleToggleFavorite}
            onOpenMixer={() => handleNavigate('sounds')}
            onOpenTimer={() => setTimerOpen(true)}
          />
        )}

        {tab === 'sounds' && (
          <SoundsMixerView
            activeSceneName={activeScene?.name ?? 'Mezcla libre'}
            mix={activeMix}
            isPlaying={isPlaying}
            onToggleSound={handleToggleSound}
            onChangeVolume={handleChangeSoundVolume}
            onClearMix={handleClearMix}
            onTogglePlay={handleTogglePlay}
            onSaveAsScene={handleSaveAsScene}
          />
        )}

        {tab === 'favorites' && (
          <FavoritesView
            favoriteScenes={favoriteScenes}
            activeSceneId={activeSceneId}
            isPlaying={isPlaying}
            onSelectScene={handleSelectScene}
            onRemoveFavorite={handleToggleFavorite}
            onDeleteCustomScene={handleDeleteCustomScene}
            onGoToScenes={() => handleNavigate('scenes')}
          />
        )}

        {tab === 'settings' && (
          <SleepSettingsView
            store={store}
            onUpdateConfig={handleUpdateConfig}
            onImportStore={setStore}
            onResetDefaults={() =>
              setStore((prev) => ({
                ...prev,
                settings: DEFAULT_SLEEP_STORE.settings,
              }))
            }
          />
        )}
      </main>

      {/* Docked Desktop Player Bar */}
      <PlayerBar
        sceneName={activeScene?.name ?? 'Mezcla personalizada'}
        activeLayerCount={activeLayerCount}
        isPlaying={isPlaying}
        masterVolume={store.settings.masterVolume}
        timerRemainingSec={timerRemainingSec}
        onTogglePlay={handleTogglePlay}
        onMasterVolumeChange={(vol) => handleUpdateConfig({ masterVolume: vol })}
        onOpenTimer={() => setTimerOpen(true)}
        onOpenMixer={() => handleNavigate('sounds')}
      />

      {/* Mobile Bottom Tab Bar (52px header + 64px bar = 116px <= 15% of 844px) */}
      <nav
        aria-label="Navegación móvil"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 pb-safe bg-[var(--surface)]/95 backdrop-blur-md border-t border-[var(--hairline)] grid grid-cols-4 items-center"
      >
        {NAV_TABS.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigate(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`min-h-[44px] h-full flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                active ? 'text-[var(--accent)] font-medium' : 'text-[var(--ink-muted)]'
              }`}
            >
              <Icon className="w-5 h-5" strokeWidth={active ? 2 : 1.6} />
              <span className="text-[11px] leading-none">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <TimerSheet
        open={timerOpen}
        timerRemainingSec={timerRemainingSec}
        fadeOutSeconds={store.settings.fadeOutSeconds}
        onSelectMinutes={handleSelectTimerMinutes}
        onClose={() => setTimerOpen(false)}
      />
    </div>
  );
}
