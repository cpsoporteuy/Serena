import { useState } from 'react';
import { X, Clock } from 'lucide-react';
import { TIMER_PRESETS } from '../data/sleepContent';
import { formatRemaining } from '../lib/sleepStorage';

interface TimerSheetProps {
  open: boolean;
  timerRemainingSec: number | null;
  fadeOutSeconds: number;
  onSelectMinutes: (minutes: number | null) => void;
  onClose: () => void;
}

export function TimerSheet({
  open,
  timerRemainingSec,
  fadeOutSeconds,
  onSelectMinutes,
  onClose,
}: TimerSheetProps) {
  const [customMinutes, setCustomMinutes] = useState(40);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#060c12]/65 backdrop-blur-sm p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Temporizador de sueño"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-[var(--surface)] border border-[var(--hairline)] p-6 sm:p-7 space-y-6 pb-8 sm:pb-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1.5 rounded-full bg-[var(--hairline)] mx-auto -mt-2" />

        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <Clock className="w-5 h-5 text-[var(--accent)]" strokeWidth={1.75} />
            <div>
              <h2 className="font-display text-2xl text-[var(--ink)] leading-none">Temporizador</h2>
              <p className="mt-1.5 text-xs text-[var(--ink-muted)]">
                {fadeOutSeconds > 0
                  ? `El audio se atenúa suavemente durante los últimos ${fadeOutSeconds} s.`
                  : 'El audio se detendrá al cumplirse el tiempo.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar temporizador"
            className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {timerRemainingSec !== null && (
          <div className="rounded-2xl bg-[var(--accent-soft)] py-4 px-5 flex items-center justify-between">
            <span className="text-sm text-[var(--ink)]">Tiempo restante</span>
            <span className="font-mono text-2xl tabular-nums text-[var(--accent)]">
              {formatRemaining(timerRemainingSec)}
            </span>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {TIMER_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                onSelectMinutes(preset.minutes);
                onClose();
              }}
              className="min-h-[46px] px-3.5 py-2.5 rounded-xl border border-[var(--hairline)] hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] text-sm font-medium text-[var(--ink)] transition-colors cursor-pointer whitespace-nowrap"
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="pt-4 border-t border-[var(--hairline)] space-y-3">
          <div className="flex items-baseline justify-between text-xs text-[var(--ink-muted)]">
            <span>Duración personalizada</span>
            <span className="font-mono text-sm tabular-nums text-[var(--ink)]">
              {customMinutes} min
            </span>
          </div>
          <input
            type="range"
            min={5}
            max={180}
            step={5}
            value={customMinutes}
            onChange={(e) => setCustomMinutes(Number(e.target.value))}
            aria-label="Minutos personalizados"
            className="serena-slider"
          />
          <button
            type="button"
            onClick={() => {
              onSelectMinutes(customMinutes);
              onClose();
            }}
            className="min-h-[46px] w-full rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] text-sm font-medium transition-colors cursor-pointer"
          >
            Fijar {customMinutes} min
          </button>
        </div>
      </div>
    </div>
  );
}
