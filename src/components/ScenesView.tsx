import { useMemo, useState } from 'react';
import { Play, Pause, Heart, Sliders, Clock, Plus } from 'lucide-react';
import type { SceneItem, SoundId } from '../types';
import { SOUND_LIBRARY } from '../data/sleepContent';
import { formatRemaining } from '../lib/sleepStorage';
import { ResilientImage } from './ResilientImage';
import { SceneAmbientCanvas } from './SceneAmbientCanvas';

interface ScenesViewProps {
  scenes: SceneItem[];
  activeSceneId: string | null;
  isPlaying: boolean;
  favoriteIds: string[];
  timerRemainingSec: number | null;
  activeMixCount: number;
  onSelectScene: (scene: SceneItem, autoPlay?: boolean) => void;
  onTogglePlay: () => void;
  onToggleFavorite: (sceneId: string) => void;
  onOpenMixer: () => void;
  onOpenTimer: () => void;
}

const CATEGORY_TABS: { id: 'all' | SceneItem['category']; label: string }[] = [
  { id: 'all', label: 'Todas' },
  { id: 'costa', label: 'Costa' },
  { id: 'campo', label: 'Campo' },
  { id: 'bosque', label: 'Bosque y agua' },
  { id: 'enmascarar', label: 'Ruido y radio' },
  { id: 'personalizada', label: 'Mis escenas' },
];

export function ScenesView({
  scenes,
  activeSceneId,
  isPlaying,
  favoriteIds,
  timerRemainingSec,
  activeMixCount,
  onSelectScene,
  onTogglePlay,
  onToggleFavorite,
  onOpenMixer,
  onOpenTimer,
}: ScenesViewProps) {
  const [filter, setFilter] = useState<'all' | SceneItem['category']>('all');

  const soundNameMap = useMemo(
    () => new Map(SOUND_LIBRARY.map((s) => [s.id, s.name])),
    []
  );

  const featuredScene = useMemo(
    () => scenes.find((s) => s.id === activeSceneId) ?? scenes[0],
    [activeSceneId, scenes]
  );

  const filteredScenes = useMemo(() => {
    if (filter === 'all') return scenes;
    return scenes.filter((s) => s.category === filter);
  }, [filter, scenes]);

  const isFeaturedFav = featuredScene ? favoriteIds.includes(featuredScene.id) : false;

  const getLayerSummary = (scene: SceneItem) => {
    const names = Object.entries(scene.mix)
      .filter(([, vol]) => (vol ?? 0) > 0)
      .map(([id]) => soundNameMap.get(id as SoundId) ?? id);
    if (names.length === 0) return 'Sin sonidos';
    return names.slice(0, 3).join(' · ') + (names.length > 3 ? ` +${names.length - 3}` : '');
  };

  return (
    <div className="space-y-10 md:space-y-12">
      {/* Immersive Featured Stage with Lightweight Ambient Animation */}
      {featuredScene && (
        <section className="relative rounded-3xl overflow-hidden border border-[var(--hairline)] min-h-[340px] sm:min-h-[400px] lg:min-h-[430px] flex flex-col justify-between bg-[#09121a] text-white">
          {featuredScene.imageUrl ? (
            <ResilientImage
              src={featuredScene.imageUrl}
              alt={featuredScene.name}
              fallbackTitle={featuredScene.name}
              className={`absolute inset-0 w-full h-full object-cover transition-transform duration-[4000ms] ease-out ${
                isPlaying ? 'scale-[1.04]' : 'scale-100'
              }`}
            />
          ) : (
            <div
              className={`absolute inset-0 bg-gradient-to-br ${
                featuredScene.gradientClass ?? 'from-[#0d1822] via-[#152836] to-[#0b131b]'
              }`}
            />
          )}

          {/* Measured scrim for crisp text legibility */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#060c12]/90 via-[#060c12]/35 to-[#060c12]/30" />

          {/* Lightweight living animation canvas */}
          <SceneAmbientCanvas
            sceneId={featuredScene.id}
            playing={isPlaying}
            intensity="normal"
          />

          {/* Top subtle row inside stage */}
          <div className="relative z-10 p-6 sm:p-8 flex items-center justify-between gap-4">
            <p className="text-xs sm:text-sm text-white/80">
              {featuredScene.subtitle} · {activeMixCount} {activeMixCount === 1 ? 'sonido' : 'sonidos'} activos
            </p>
            <button
              type="button"
              onClick={() => onToggleFavorite(featuredScene.id)}
              aria-label={isFeaturedFav ? 'Quitar de favoritos' : 'Añadir a favoritos'}
              aria-pressed={isFeaturedFav}
              className="min-h-[44px] min-w-[44px] rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-sm flex items-center justify-center transition-colors cursor-pointer"
            >
              <Heart
                className="w-5 h-5"
                strokeWidth={1.75}
                fill={isFeaturedFav ? 'currentColor' : 'none'}
              />
            </button>
          </div>

          {/* Bottom title & primary playback actions */}
          <div className="relative z-10 p-6 sm:p-8 lg:p-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-xl">
              <h1 className="font-display text-[clamp(2.1rem,4.5vw,3.5rem)] leading-[1.06] text-white">
                {featuredScene.name}
              </h1>
              <p className="mt-3 text-sm sm:text-base leading-relaxed text-white/85">
                {featuredScene.description}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onTogglePlay}
                className="min-h-[48px] px-6 py-3 rounded-xl bg-white text-[#102029] hover:bg-[#e1eff1] text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-4 h-4" strokeWidth={2} />
                    <span>Pausar</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" strokeWidth={2} />
                    <span>Reproducir</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onOpenMixer}
                className="min-h-[48px] px-4 py-3 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-sm text-white text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Sliders className="w-4 h-4" strokeWidth={1.75} />
                <span>Personalizar</span>
              </button>

              <button
                type="button"
                onClick={onOpenTimer}
                className="min-h-[48px] px-4 py-3 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-sm text-white text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer font-mono tabular-nums"
              >
                <Clock className="w-4 h-4" strokeWidth={1.75} />
                <span>
                  {timerRemainingSec !== null
                    ? formatRemaining(timerRemainingSec)
                    : 'Temporizador'}
                </span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Filter Bar + Heading */}
      <section className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl md:text-3xl text-[var(--ink)]">
              Escenas para descansar
            </h2>
            <p className="mt-1 text-sm text-[var(--ink-muted)]">
              Experiencias listas para reproducir o ajustar sonido por sonido.
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--surface-subtle)] border border-[var(--hairline)] overflow-x-auto max-w-full">
            {CATEGORY_TABS.map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[var(--surface)] text-[var(--ink)] shadow-sm'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Empty state for custom filter */}
        {filteredScenes.length === 0 ? (
          <div className="rounded-2xl border border-[var(--hairline)] bg-[var(--surface)] py-12 px-6 text-center space-y-4">
            <p className="font-display text-xl text-[var(--ink)]">
              Todavía no guardaste escenas propias
            </p>
            <p className="text-sm text-[var(--ink-muted)] max-w-md mx-auto">
              Ve a Sonidos, combina las capas que más te gusten con su volumen independiente y guárdala como escena.
            </p>
            <button
              type="button"
              onClick={onOpenMixer}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Crear mi mezcla</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredScenes.map((scene) => {
              const isSelected = scene.id === activeSceneId;
              const isFav = favoriteIds.includes(scene.id);
              const playingThis = isSelected && isPlaying;

              return (
                <article
                  key={scene.id}
                  className={`group relative rounded-2xl overflow-hidden border transition-colors bg-[var(--surface)] flex flex-col ${
                    isSelected
                      ? 'border-[var(--accent)]'
                      : 'border-[var(--hairline)] hover:border-[var(--accent)]/60'
                  }`}
                >
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => onSelectScene(scene, true)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectScene(scene, true);
                      }
                    }}
                    className="relative h-48 overflow-hidden bg-[#0e1922] cursor-pointer"
                  >
                    {scene.imageUrl ? (
                      <ResilientImage
                        src={scene.imageUrl}
                        alt={scene.name}
                        fallbackTitle={scene.name}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div
                        className={`w-full h-full bg-gradient-to-br ${
                          scene.gradientClass ?? 'from-[#0d1822] via-[#152836] to-[#0b131b]'
                        }`}
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#060c12]/75 via-[#060c12]/10 to-transparent" />

                    {playingThis && (
                      <SceneAmbientCanvas
                        sceneId={scene.id}
                        playing
                        intensity="subtle"
                      />
                    )}

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleFavorite(scene.id);
                      }}
                      aria-label={isFav ? `Quitar ${scene.name} de favoritos` : `Guardar ${scene.name} en favoritos`}
                      aria-pressed={isFav}
                      className="absolute top-3 right-3 min-h-[40px] min-w-[40px] rounded-full bg-[#060c12]/45 hover:bg-[#060c12]/65 backdrop-blur-sm text-white flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <Heart
                        className="w-4 h-4"
                        strokeWidth={1.75}
                        fill={isFav ? 'currentColor' : 'none'}
                      />
                    </button>

                    <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-white">
                      <span className="text-xs text-white/85">{scene.subtitle}</span>
                      <span className="w-9 h-9 rounded-full bg-white/90 text-[#102029] flex items-center justify-center">
                        {playingThis ? (
                          <Pause className="w-4 h-4" strokeWidth={2} />
                        ) : (
                          <Play className="w-4 h-4 ml-0.5" strokeWidth={2} />
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onSelectScene(scene, true)}
                      className="text-left cursor-pointer"
                    >
                      <h3 className="font-display text-xl text-[var(--ink)] group-hover:text-[var(--accent)] transition-colors">
                        {scene.name}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-muted)] line-clamp-2">
                        {scene.description}
                      </p>
                    </button>

                    <div className="pt-3 border-t border-[var(--hairline)] flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
                      <span className="truncate">{getLayerSummary(scene)}</span>
                      {playingThis && (
                        <span className="font-medium text-[var(--accent)] whitespace-nowrap shrink-0">
                          Sonando
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
