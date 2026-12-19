import { Heart, Play, Pause, Trash2, Compass } from 'lucide-react';
import type { SceneItem, SoundId } from '../types';
import { SOUND_LIBRARY } from '../data/sleepContent';
import { ResilientImage } from './ResilientImage';
import { SceneAmbientCanvas } from './SceneAmbientCanvas';

interface FavoritesViewProps {
  favoriteScenes: SceneItem[];
  activeSceneId: string | null;
  isPlaying: boolean;
  onSelectScene: (scene: SceneItem, autoPlay?: boolean) => void;
  onRemoveFavorite: (sceneId: string) => void;
  onDeleteCustomScene: (sceneId: string) => void;
  onGoToScenes: () => void;
}

export function FavoritesView({
  favoriteScenes,
  activeSceneId,
  isPlaying,
  onSelectScene,
  onRemoveFavorite,
  onDeleteCustomScene,
  onGoToScenes,
}: FavoritesViewProps) {
  const soundNameMap = new Map(SOUND_LIBRARY.map((s) => [s.id, s.name]));

  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-display text-[clamp(2rem,3.4vw,2.75rem)] leading-tight text-[var(--ink)]">
          Favoritos
        </h1>
        <p className="mt-2 text-sm sm:text-base text-[var(--ink-muted)] max-w-2xl">
          Acceso rápido a tus escenas nocturnas preferidas y a tus mezclas personalizadas.
        </p>
      </div>

      {favoriteScenes.length === 0 ? (
        <div className="rounded-3xl border border-[var(--hairline)] bg-[var(--surface)] py-16 px-6 text-center space-y-4 max-w-2xl">
          <Heart className="w-8 h-8 mx-auto text-[var(--ink-muted)]" strokeWidth={1.5} />
          <h2 className="font-display text-2xl text-[var(--ink)]">
            Aún no tienes escenas favoritas
          </h2>
          <p className="text-sm text-[var(--ink-muted)] max-w-md mx-auto">
            Pulsa el corazón en Noctilucas, Atardecer en la playa o en cualquier mezcla que crees para tenerlas aquí al alcance antes de dormir.
          </p>
          <button
            type="button"
            onClick={onGoToScenes}
            className="min-h-[46px] px-6 py-3 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
          >
            <Compass className="w-4 h-4" />
            <span>Explorar escenas</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {favoriteScenes.map((scene) => {
            const isSelected = scene.id === activeSceneId;
            const playingThis = isSelected && isPlaying;
            const layers = Object.entries(scene.mix)
              .filter(([, vol]) => (vol ?? 0) > 0)
              .map(([id]) => soundNameMap.get(id as SoundId) ?? id)
              .join(' · ');

            return (
              <article
                key={scene.id}
                className={`rounded-2xl overflow-hidden border bg-[var(--surface)] flex flex-col sm:flex-row transition-colors ${
                  isSelected ? 'border-[var(--accent)]' : 'border-[var(--hairline)]'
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
                  className="relative h-44 sm:h-auto sm:w-48 shrink-0 bg-[#0d1822] cursor-pointer overflow-hidden"
                >
                  {scene.imageUrl ? (
                    <ResilientImage
                      src={scene.imageUrl}
                      alt={scene.name}
                      fallbackTitle={scene.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div
                      className={`w-full h-full bg-gradient-to-br ${
                        scene.gradientClass ?? 'from-[#0d1822] via-[#152836] to-[#0b131b]'
                      }`}
                    />
                  )}
                  <div className="absolute inset-0 bg-[#060c12]/35" />
                  {playingThis && (
                    <SceneAmbientCanvas sceneId={scene.id} playing intensity="subtle" />
                  )}
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="w-11 h-11 rounded-full bg-white/90 text-[#102029] flex items-center justify-center">
                      {playingThis ? (
                        <Pause className="w-4 h-4" strokeWidth={2} />
                      ) : (
                        <Play className="w-4 h-4 ml-0.5" strokeWidth={2} />
                      )}
                    </span>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4 min-w-0">
                  <div>
                    <p className="text-xs text-[var(--ink-muted)]">
                      {scene.isCustom ? 'Personalizada' : scene.subtitle}
                    </p>
                    <h2 className="mt-1 font-display text-xl text-[var(--ink)] truncate">
                      {scene.name}
                    </h2>
                    <p className="mt-2 text-xs text-[var(--ink-muted)] line-clamp-2">
                      {layers || 'Sin sonidos configurados'}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-3 border-t border-[var(--hairline)]">
                    <button
                      type="button"
                      onClick={() => onSelectScene(scene, true)}
                      className="text-sm font-medium text-[var(--accent)] hover:underline cursor-pointer"
                    >
                      {playingThis ? 'Sonando ahora' : 'Reproducir'}
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onRemoveFavorite(scene.id)}
                        aria-label={`Quitar ${scene.name} de favoritos`}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[var(--accent)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
                      >
                        <Heart className="w-4 h-4" fill="currentColor" strokeWidth={1.75} />
                      </button>

                      {scene.isCustom && (
                        <button
                          type="button"
                          onClick={() => onDeleteCustomScene(scene.id)}
                          aria-label={`Eliminar ${scene.name}`}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[var(--ink-muted)] hover:text-[#9c5a6c] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" strokeWidth={1.6} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
