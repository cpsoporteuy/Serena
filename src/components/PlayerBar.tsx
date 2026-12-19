import { Play, Pause, Clock, Volume2, VolumeX, Sliders } from 'lucide-react';
import { formatRemaining } from '../lib/sleepStorage';

interface PlayerBarProps {
  sceneName: string;
  activeLayerCount: number;
  isPlaying: boolean;
  masterVolume: number;
  timerRemainingSec: number | null;
  onTogglePlay: () => void;
  onMasterVolumeChange: (vol: number) => void;
  onOpenTimer: () => void;
  onOpenMixer: () => void;
}

export function PlayerBar({
  sceneName,
  activeLayerCount,
  isPlaying,
  masterVolume,
  timerRemainingSec,
  onTogglePlay,
  onMasterVolumeChange,
  onOpenTimer,
  onOpenMixer,
}: PlayerBarProps) {
  return (
    <div className="hidden md:block sticky bottom-0 z-30 border-t border-[var(--hairline)] bg-[var(--surface)]/95 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-8 h-[72px] flex items-center justify-between gap-6">
        <div className="flex items-center gap-4 min-w-0">
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pausar reproducción' : 'Iniciar reproducción'}
            className="min-h-[44px] min-w-[44px] rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] flex items-center justify-center transition-colors shrink-0 cursor-pointer"
          >
            {isPlaying ? (
              <Pause className="w-4 h-4" strokeWidth={2} />
            ) : (
              <Play className="w-4 h-4 ml-0.5" strokeWidth={2} />
            )}
          </button>

          <div className="min-w-0">
            <p className="text-sm font-medium text-[var(--ink)] truncate">{sceneName}</p>
            <p className="text-xs text-[var(--ink-muted)] tabular-nums truncate">
              {isPlaying ? 'Reproduciendo' : 'En pausa'} · {activeLayerCount}{' '}
              {activeLayerCount === 1 ? 'sonido' : 'sonidos'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-6 shrink-0">
          <div className="flex items-center gap-2.5 w-36">
            <button
              type="button"
              onClick={() => onMasterVolumeChange(masterVolume > 0.01 ? 0 : 0.85)}
              aria-label={masterVolume > 0.01 ? 'Silenciar' : 'Activar volumen'}
              className="text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
            >
              {masterVolume <= 0.01 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={masterVolume}
              onChange={(e) => onMasterVolumeChange(Number(e.target.value))}
              aria-label="Volumen maestro"
              className="serena-slider"
            />
          </div>

          <button
            type="button"
            onClick={onOpenTimer}
            className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[var(--hairline)] hover:border-[var(--accent)] text-xs font-mono tabular-nums text-[var(--ink)] inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Clock className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>
              {timerRemainingSec !== null ? formatRemaining(timerRemainingSec) : 'Temporizador'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenMixer}
            className="min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-subtle)] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Mezclador</span>
          </button>
        </div>
      </div>
    </div>
  );
}
