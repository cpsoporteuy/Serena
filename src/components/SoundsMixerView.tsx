import { useMemo, useState } from 'react';
import {
  Waves,
  CloudRain,
  Droplets,
  CloudLightning,
  Wind,
  Trees,
  Flame,
  Moon,
  Sparkles,
  Volume2,
  Radio,
  AudioLines,
  Fan,
  BookmarkPlus,
  RotateCcw,
  Play,
  Pause,
  Check,
} from 'lucide-react';
import type { SoundCategory, SoundId, SoundMix } from '../types';
import { SOUND_CATEGORIES, SOUND_LIBRARY } from '../data/sleepContent';

interface SoundsMixerViewProps {
  activeSceneName: string;
  mix: SoundMix;
  isPlaying: boolean;
  onToggleSound: (id: SoundId) => void;
  onChangeVolume: (id: SoundId, volume: number) => void;
  onClearMix: () => void;
  onTogglePlay: () => void;
  onSaveAsScene: (name: string, subtitle: string) => void;
}

const SOUND_ICONS: Record<SoundId, typeof Waves> = {
  waves: Waves,
  night_sea: Sparkles,
  rain: CloudRain,
  stream: Droplets,
  thunder: CloudLightning,
  wind: Wind,
  leaves: Trees,
  fire: Flame,
  brown_noise: Volume2,
  white_noise: AudioLines,
  pink_noise: AudioLines,
  violet_noise: AudioLines,
  radio_static: Radio,
  fan: Fan,
  crickets: Moon,
  cicadas: Moon,
  owl: Moon,
};

export function SoundsMixerView({
  activeSceneName,
  mix,
  isPlaying,
  onToggleSound,
  onChangeVolume,
  onClearMix,
  onTogglePlay,
  onSaveAsScene,
}: SoundsMixerViewProps) {
  const [category, setCategory] = useState<'all' | SoundCategory>('all');
  const [showSaveForm, setShowSaveForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newSubtitle, setNewSubtitle] = useState('Mezcla personalizada');
  const [savedNotice, setSavedNotice] = useState(false);

  const activeIds = useMemo(
    () => (Object.entries(mix) as [SoundId, number | undefined][]).filter(([, v]) => (v ?? 0) > 0.001),
    [mix]
  );

  const visibleSounds = useMemo(() => {
    if (category === 'all') return SOUND_LIBRARY;
    return SOUND_LIBRARY.filter((s) => s.category === category);
  }, [category]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed || activeIds.length === 0) return;
    onSaveAsScene(trimmed, newSubtitle.trim() || 'Mezcla personalizada');
    setNewName('');
    setNewSubtitle('Mezcla personalizada');
    setShowSaveForm(false);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 3000);
  };

  return (
    <div className="space-y-10">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div>
          <h1 className="font-display text-[clamp(2rem,3.4vw,2.75rem)] leading-tight text-[var(--ink)]">
            Mezclador de sonidos
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[var(--ink-muted)] max-w-2xl">
            Activa tantos elementos como quieras y regula el volumen independiente de cada uno. Base actual: <span className="text-[var(--ink)] font-medium">{activeSceneName}</span> · <span className="tabular-nums">{activeIds.length} {activeIds.length === 1 ? 'activo' : 'activos'}</span>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onTogglePlay}
            disabled={activeIds.length === 0}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-45 text-[var(--accent-ink)] text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span>{isPlaying ? 'Pausar' : 'Escuchar mezcla'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowSaveForm((prev) => !prev)}
            disabled={activeIds.length === 0}
            className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[var(--hairline)] hover:border-[var(--accent)] disabled:opacity-45 text-[var(--ink)] text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookmarkPlus className="w-4 h-4" />
            <span>Guardar escena</span>
          </button>

          <button
            type="button"
            onClick={onClearMix}
            disabled={activeIds.length === 0}
            className="min-h-[44px] px-3.5 py-2.5 rounded-xl text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-subtle)] disabled:opacity-40 text-sm inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Limpiar</span>
          </button>
        </div>
      </div>

      {savedNotice && (
        <div
          role="status"
          className="rounded-xl bg-[var(--accent-soft)] border border-[var(--accent)]/25 px-4 py-3 text-sm text-[var(--accent)] flex items-center gap-2 max-w-xl"
        >
          <Check className="w-4 h-4 shrink-0" />
          <span>Tu escena personalizada se guardó en Escenas y Favoritos.</span>
        </div>
      )}

      {/* Save custom scene inline drawer */}
      {showSaveForm && (
        <form
          onSubmit={handleSave}
          className="bg-[var(--surface)] border border-[var(--accent)]/40 rounded-2xl p-6 max-w-2xl space-y-4"
        >
          <h2 className="font-display text-xl text-[var(--ink)]">Guardar mezcla actual como escena</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="custom-scene-name" className="block text-xs text-[var(--ink-muted)] mb-1.5">
                Nombre de la escena
              </label>
              <input
                id="custom-scene-name"
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Ej. Noche de lluvia en casa"
                className="w-full min-h-[44px] rounded-xl bg-[var(--canvas)] border border-[var(--hairline)] focus:border-[var(--accent)] focus:outline-none px-4 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)]"
              />
            </div>
            <div>
              <label htmlFor="custom-scene-sub" className="block text-xs text-[var(--ink-muted)] mb-1.5">
                Descripción corta
              </label>
              <input
                id="custom-scene-sub"
                type="text"
                value={newSubtitle}
                onChange={(e) => setNewSubtitle(e.target.value)}
                placeholder="Ej. Para dormir rápido"
                className="w-full min-h-[44px] rounded-xl bg-[var(--canvas)] border border-[var(--hairline)] focus:border-[var(--accent)] focus:outline-none px-4 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)]"
              />
            </div>
          </div>
          <div className="flex items-center gap-3 pt-1">
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] text-sm font-medium cursor-pointer"
            >
              Guardar en favoritos
            </button>
            <button
              type="button"
              onClick={() => setShowSaveForm(false)}
              className="min-h-[44px] px-4 py-2.5 text-sm text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {/* Category Filter */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--surface-subtle)] border border-[var(--hairline)] self-start inline-flex overflow-x-auto max-w-full">
        {SOUND_CATEGORIES.map((cat) => {
          const active = category === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[var(--surface)] text-[var(--ink)] shadow-sm'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Sound Layers Grid with Independent Sliders */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {visibleSounds.map((sound) => {
          const Icon = SOUND_ICONS[sound.id];
          const volume = mix[sound.id] ?? 0;
          const active = volume > 0.001;

          return (
            <div
              key={sound.id}
              className={`rounded-2xl border p-5 transition-colors flex flex-col justify-between gap-5 ${
                active
                  ? 'bg-[var(--accent-soft)]/60 dark:bg-[var(--accent-soft)] border-[var(--accent)]'
                  : 'bg-[var(--surface)] border-[var(--hairline)] hover:border-[var(--ink-muted)]/50'
              }`}
            >
              <button
                type="button"
                onClick={() => onToggleSound(sound.id)}
                aria-pressed={active}
                className="flex items-start gap-4 text-left cursor-pointer"
              >
                <span
                  className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                    active
                      ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                      : 'bg-[var(--surface-subtle)] text-[var(--ink-muted)]'
                  }`}
                >
                  <Icon className="w-5 h-5" strokeWidth={1.75} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-base font-medium text-[var(--ink)] truncate">
                      {sound.name}
                    </p>
                    <span className="font-mono text-xs tabular-nums text-[var(--ink-muted)] shrink-0">
                      {active ? `${Math.round(volume * 100)}%` : 'Apagado'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
                    {sound.description}
                  </p>
                </div>
              </button>

              <div className="space-y-1.5 pt-1">
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={volume}
                  onChange={(e) => onChangeVolume(sound.id, Number(e.target.value))}
                  aria-label={`Volumen de ${sound.name}`}
                  className="serena-slider"
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
