import { useRef, useState } from 'react';
import { Download, Upload, RotateCcw, Check, Smartphone } from 'lucide-react';
import type { SerenaConfig, SerenaSleepStore, ThemeMode } from '../types';
import { TIMER_PRESETS } from '../data/sleepContent';

interface SleepSettingsViewProps {
  store: SerenaSleepStore;
  onUpdateConfig: (patch: Partial<SerenaConfig>) => void;
  onImportStore: (data: SerenaSleepStore) => void;
  onResetDefaults: () => void;
}

const THEME_OPTIONS: { id: ThemeMode; label: string; desc: string }[] = [
  { id: 'auto-time', label: 'Automático por hora', desc: 'Oscuro por la noche según tu horario' },
  { id: 'auto-system', label: 'Según dispositivo', desc: 'Sigue el tema del sistema' },
  { id: 'dark', label: 'Siempre oscuro', desc: 'Ideal en la habitación' },
  { id: 'light', label: 'Siempre claro', desc: 'Tonos suaves de día' },
];

const FADE_OPTIONS = [0, 15, 30, 60];

export function SleepSettingsView({
  store,
  onUpdateConfig,
  onImportStore,
  onResetDefaults,
}: SleepSettingsViewProps) {
  const { settings } = store;
  const [feedback, setFeedback] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const showFeedback = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(null), 3200);
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(store, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `serena-escenas-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showFeedback('Respaldo de escenas y favoritos descargado.');
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as Partial<SerenaSleepStore>;
      if (!Array.isArray(parsed.favoriteIds) || !Array.isArray(parsed.customScenes)) {
        showFeedback('El archivo no coincide con el formato de Serena.');
        return;
      }
      onImportStore({
        version: 2,
        favoriteIds: parsed.favoriteIds,
        customScenes: parsed.customScenes,
        lastSceneId: parsed.lastSceneId ?? 'noctilucas',
        settings: {
          ...settings,
          ...(parsed.settings ?? {}),
        },
      });
      showFeedback('Escenas y ajustes restaurados.');
    } catch {
      showFeedback('No se pudo leer el archivo.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-10 max-w-3xl">
      <div>
        <h1 className="font-display text-[clamp(2rem,3.4vw,2.75rem)] leading-tight text-[var(--ink)]">
          Configuración
        </h1>
        <p className="mt-2 text-sm sm:text-base text-[var(--ink-muted)]">
          Ajusta el modo oscuro automático, el comportamiento del temporizador y la reproducción en segundo plano.
        </p>
      </div>

      {feedback && (
        <div
          role="status"
          className="rounded-xl bg-[var(--accent-soft)] border border-[var(--accent)]/25 px-4 py-3 text-sm text-[var(--accent)] flex items-center gap-2"
        >
          <Check className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Modo oscuro automático */}
      <section className="bg-[var(--surface)] border border-[var(--hairline)] rounded-3xl p-6 md:p-8 space-y-6">
        <h2 className="font-display text-2xl text-[var(--ink)]">Apariencia y modo oscuro automático</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {THEME_OPTIONS.map((opt) => {
            const active = settings.themeMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdateConfig({ themeMode: opt.id })}
                className={`min-h-[64px] text-left px-4 py-3 rounded-2xl border transition-colors cursor-pointer ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--hairline)] hover:bg-[var(--surface-subtle)] text-[var(--ink)]'
                }`}
              >
                <p className="text-sm font-medium">{opt.label}</p>
                <p className="text-xs text-[var(--ink-muted)] mt-0.5">{opt.desc}</p>
              </button>
            );
          })}
        </div>

        {settings.themeMode === 'auto-time' && (
          <div className="pt-4 border-t border-[var(--hairline)] grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-2">
              <label htmlFor="dark-start" className="flex justify-between text-xs text-[var(--ink-muted)]">
                <span>Inicio modo oscuro</span>
                <span className="font-mono tabular-nums text-[var(--ink)]">
                  {String(settings.darkStartHour).padStart(2, '0')}:00
                </span>
              </label>
              <input
                id="dark-start"
                type="range"
                min={17}
                max={23}
                step={1}
                value={settings.darkStartHour}
                onChange={(e) => onUpdateConfig({ darkStartHour: Number(e.target.value) })}
                className="serena-slider"
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="dark-end" className="flex justify-between text-xs text-[var(--ink-muted)]">
                <span>Vuelta a modo claro</span>
                <span className="font-mono tabular-nums text-[var(--ink)]">
                  {String(settings.darkEndHour).padStart(2, '0')}:00
                </span>
              </label>
              <input
                id="dark-end"
                type="range"
                min={5}
                max={10}
                step={1}
                value={settings.darkEndHour}
                onChange={(e) => onUpdateConfig({ darkEndHour: Number(e.target.value) })}
                className="serena-slider"
              />
            </div>
          </div>
        )}
      </section>

      {/* Audio, Temporizador y Segundo plano */}
      <section className="bg-[var(--surface)] border border-[var(--hairline)] rounded-3xl p-6 md:p-8 space-y-6">
        <h2 className="font-display text-2xl text-[var(--ink)]">Audio y descanso</h2>

        <div className="space-y-2">
          <div className="flex items-baseline justify-between">
            <label htmlFor="master-vol-cfg" className="text-sm font-medium text-[var(--ink)]">
              Volumen maestro
            </label>
            <span className="font-mono text-sm tabular-nums text-[var(--accent)]">
              {Math.round(settings.masterVolume * 100)}%
            </span>
          </div>
          <input
            id="master-vol-cfg"
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={settings.masterVolume}
            onChange={(e) => onUpdateConfig({ masterVolume: Number(e.target.value) })}
            className="serena-slider"
          />
        </div>

        <div className="pt-4 border-t border-[var(--hairline)] space-y-3">
          <p className="text-sm font-medium text-[var(--ink)]">Temporizador predeterminado</p>
          <div className="flex flex-wrap gap-2">
            {TIMER_PRESETS.map((preset) => {
              const active = settings.defaultTimerMinutes === preset.minutes;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => onUpdateConfig({ defaultTimerMinutes: preset.minutes })}
                  className={`min-h-[40px] px-3.5 py-1.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--hairline)] text-[var(--ink-muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-4 border-t border-[var(--hairline)] space-y-3">
          <p className="text-sm font-medium text-[var(--ink)]">Desvanecimiento suave al terminar</p>
          <div className="flex flex-wrap gap-2">
            {FADE_OPTIONS.map((sec) => {
              const active = settings.fadeOutSeconds === sec;
              return (
                <button
                  key={sec}
                  type="button"
                  onClick={() => onUpdateConfig({ fadeOutSeconds: sec })}
                  className={`min-h-[40px] px-3.5 py-1.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer tabular-nums ${
                    active
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--hairline)] text-[var(--ink-muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  {sec === 0 ? 'Corte directo' : `${sec} segundos`}
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-4 border-t border-[var(--hairline)] flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-[var(--ink)]">
              Reproducción en segundo plano
            </p>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">
              Activa controles de pantalla bloqueada y mantiene el flujo de audio al apagar la pantalla cuando el navegador lo permite.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.backgroundAudioEnabled}
            onClick={() =>
              onUpdateConfig({ backgroundAudioEnabled: !settings.backgroundAudioEnabled })
            }
            className={`min-h-[36px] w-14 rounded-full p-1 transition-colors cursor-pointer shrink-0 flex items-center ${
              settings.backgroundAudioEnabled
                ? 'bg-[var(--accent)] justify-end'
                : 'bg-[var(--hairline)] justify-start'
            }`}
          >
            <span className="w-6 h-6 rounded-full bg-white shadow-sm" />
          </button>
        </div>

        <div className="rounded-2xl bg-[var(--surface-subtle)] p-4 flex items-start gap-3 text-xs leading-relaxed text-[var(--ink-muted)]">
          <Smartphone className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
          <p>
            En navegadores móviles, la reproducción con pantalla apagada funciona mejor manteniendo la pestaña activa antes de bloquear el equipo y usando los controles multimedia del sistema (Media Session). En iOS o Android puede variar según el ahorro de batería del navegador.
          </p>
        </div>
      </section>

      {/* Respaldo local */}
      <section className="bg-[var(--surface)] border border-[var(--hairline)] rounded-3xl p-6 md:p-8 space-y-5">
        <div>
          <h2 className="font-display text-2xl text-[var(--ink)]">Tus escenas guardadas</h2>
          <p className="mt-1 text-sm text-[var(--ink-muted)] tabular-nums">
            {store.favoriteIds.length} favoritos · {store.customScenes.length} mezclas personalizadas almacenadas localmente en este navegador.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] hover:opacity-90 text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Exportar respaldo</span>
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="min-h-[44px] px-5 py-2.5 rounded-xl border border-[var(--hairline)] hover:bg-[var(--surface-subtle)] text-[var(--ink)] text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>Importar respaldo</span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="sr-only"
            onChange={handleImport}
          />
          <button
            type="button"
            onClick={() => {
              onResetDefaults();
              showFeedback('Ajustes restaurados a valores iniciales.');
            }}
            className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[var(--hairline)] hover:bg-[var(--surface-subtle)] text-[var(--ink-muted)] hover:text-[var(--ink)] text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Restablecer ajustes</span>
          </button>
        </div>
      </section>
    </div>
  );
}
