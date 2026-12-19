import { useEffect, useRef } from 'react';

interface SceneAmbientCanvasProps {
  sceneId: string;
  playing: boolean;
  intensity?: 'subtle' | 'normal';
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  speed: number;
}

/**
 * Lightweight, battery-friendly ambient animation layer tailored to each nature scene.
 * Automatically honors prefers-reduced-motion and pauses when audio playback is paused.
 */
export function SceneAmbientCanvas({
  sceneId,
  playing,
  intensity = 'normal',
}: SceneAmbientCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let rafId = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const isRain = sceneId === 'cabana-lluvia' || sceneId === 'tormenta-lejana';
    const isNoctilucas = sceneId === 'noctilucas';
    const isBeach = sceneId === 'atardecer-playa';
    const isMeadow = sceneId === 'atardecer-campo';
    const isStream = sceneId === 'arroyo-montana';

    const count = isRain ? 34 : isNoctilucas ? 28 : isBeach ? 14 : 22;
    const scaleAlpha = intensity === 'subtle' ? 0.55 : 0.9;

    const particles: Particle[] = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: isRain ? -1.1 : isStream ? 0.55 + Math.random() * 0.45 : (Math.random() - 0.5) * 0.25,
      vy: isRain ? 4.2 + Math.random() * 2.4 : isMeadow ? -0.14 - Math.random() * 0.16 : (Math.random() - 0.5) * 0.18,
      size: isRain ? 10 + Math.random() * 14 : isNoctilucas ? 1.5 + Math.random() * 2.6 : 1.4 + Math.random() * 2.2,
      alpha: 0.25 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
      speed: 0.008 + Math.random() * 0.018,
    }));

    let t = 0;

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      if (playing) t += 1;

      if (isBeach) {
        // Soft sunlit horizon shimmer + gentle rolling wave veil
        const waveCycle = (Math.sin(t * 0.012) + 1) * 0.5;
        const grad = ctx.createLinearGradient(0, height * 0.42, 0, height);
        grad.addColorStop(0, `rgba(255, 224, 178, ${0.1 * scaleAlpha * (0.6 + waveCycle * 0.5)})`);
        grad.addColorStop(0.45, `rgba(255, 255, 255, ${0.06 * scaleAlpha * waveCycle})`);
        grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, height * (0.48 + waveCycle * 0.08), width, height * 0.35);

        // Moving subtle shoreline foam arc
        const shoreY = height * (0.68 + Math.sin(t * 0.01) * 0.038);
        ctx.beginPath();
        ctx.moveTo(0, shoreY);
        for (let x = 0; x <= width; x += 24) {
          const offset = Math.sin(x * 0.012 + t * 0.016) * 4;
          ctx.lineTo(x, shoreY + offset);
        }
        ctx.strokeStyle = `rgba(255, 245, 225, ${0.28 * scaleAlpha * (0.55 + waveCycle * 0.45)})`;
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      if (isNoctilucas) {
        // Subtle rolling bioluminescent tide glow
        const pulse = (Math.sin(t * 0.016) + 1) * 0.5;
        const glowY = height * (0.72 + Math.sin(t * 0.011) * 0.025);
        const tideGrad = ctx.createLinearGradient(0, glowY - 24, 0, glowY + 34);
        tideGrad.addColorStop(0, 'rgba(72, 202, 214, 0)');
        tideGrad.addColorStop(0.5, `rgba(104, 216, 224, ${0.16 * scaleAlpha * (0.5 + pulse * 0.5)})`);
        tideGrad.addColorStop(1, 'rgba(72, 202, 214, 0)');
        ctx.fillStyle = tideGrad;
        ctx.fillRect(0, glowY - 24, width, 58);
      }

      if (isRain) {
        ctx.strokeStyle = `rgba(210, 232, 240, ${0.28 * scaleAlpha})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        particles.forEach((p) => {
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + p.vx * 3, p.y + p.size);
          if (playing) {
            p.x += p.vx;
            p.y += p.vy;
            if (p.y > height + 20) {
              p.y = -20;
              p.x = Math.random() * (width + 60);
            }
            if (p.x < -20) p.x = width + 20;
          }
        });
        ctx.stroke();

        // Rare gentle distant lightning flash for storm scene
        if (sceneId === 'tormenta-lejana' && playing) {
          const cycle = t % 420;
          if (cycle > 395 && cycle < 404) {
            const flashAlpha = (1 - Math.abs(cycle - 399) / 5) * 0.14;
            ctx.fillStyle = `rgba(220, 235, 255, ${flashAlpha})`;
            ctx.fillRect(0, 0, width, height);
          }
        }
      } else {
        particles.forEach((p) => {
          const twinkle = (Math.sin(t * p.speed + p.phase) + 1) * 0.5;
          const a = p.alpha * scaleAlpha * (0.35 + twinkle * 0.65);

          if (isNoctilucas) {
            // Top half: quiet stars; bottom half: bioluminescent drifting motes
            const isTide = p.y > height * 0.55;
            ctx.fillStyle = isTide
              ? `rgba(110, 231, 240, ${a})`
              : `rgba(232, 244, 255, ${a * 0.7})`;
          } else if (isMeadow) {
            ctx.fillStyle = `rgba(255, 224, 152, ${a * 0.8})`;
          } else if (isBeach) {
            ctx.fillStyle = `rgba(255, 238, 200, ${a * 0.55})`;
          } else if (isStream) {
            ctx.fillStyle = `rgba(182, 232, 238, ${a * 0.6})`;
          } else {
            ctx.fillStyle = `rgba(210, 232, 240, ${a * 0.55})`;
          }

          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();

          if (playing) {
            p.x += p.vx;
            p.y += p.vy;
            if (p.x < -10) p.x = width + 10;
            if (p.x > width + 10) p.x = -10;
            if (p.y < -10) p.y = height + 10;
            if (p.y > height + 10) p.y = -10;
          }
        });
      }

      if (playing) {
        rafId = requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      ro.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [intensity, playing, sceneId]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full"
    />
  );
}
