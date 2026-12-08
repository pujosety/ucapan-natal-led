import { useEffect, useRef } from 'react';
import type { ParticleEffect, ParticleIntensity } from '@shared/types';

interface ParticleLayerProps {
  effect: ParticleEffect;
  intensity: ParticleIntensity;
  color: string;
}

interface Particle {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  phase: number;
}

export function ParticleLayer({ effect, intensity, color }: ParticleLayerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (effect === 'none') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const countMap: Record<ParticleIntensity, number> = {
      low: 28,
      medium: 60,
      high: 105,
    };
    const count = countMap[intensity] ?? 60;

    let width = (canvas.width = canvas.offsetWidth || window.innerWidth);
    let height = (canvas.height = canvas.offsetHeight || window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = canvas.offsetWidth || window.innerWidth;
      height = canvas.height = canvas.offsetHeight || window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    const particles: Particle[] = Array.from({ length: count }).map(() => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r:
        effect === 'bokeh'
          ? 10 + Math.random() * 28
          : effect === 'sparkles'
          ? 1.5 + Math.random() * 3.5
          : 1.5 + Math.random() * 4.5,
      vx: (Math.random() - 0.5) * (effect === 'bokeh' ? 0.35 : 0.7),
      vy:
        effect === 'snow'
          ? 0.5 + Math.random() * 1.4
          : effect === 'bokeh'
          ? -0.15 - Math.random() * 0.35
          : (Math.random() - 0.5) * 0.35,
      alpha: effect === 'bokeh' ? 0.06 + Math.random() * 0.14 : 0.35 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
    }));

    let rafId = 0;
    const draw = (t: number) => {
      ctx.clearRect(0, 0, width, height);
      const sec = t / 1000;

      for (const p of particles) {
        p.x += p.vx + (effect === 'snow' ? Math.sin(sec + p.phase) * 0.25 : 0);
        p.y += p.vy;

        if (p.y > height + p.r) p.y = -p.r;
        if (p.y < -p.r) p.y = height + p.r;
        if (p.x > width + p.r) p.x = -p.r;
        if (p.x < -p.r) p.x = width + p.r;

        const twinkle =
          effect === 'sparkles' ? 0.3 + 0.7 * Math.abs(Math.sin(sec * 2.2 + p.phase)) : 1;

        ctx.save();
        ctx.globalAlpha = p.alpha * twinkle;
        ctx.fillStyle = effect === 'snow' ? '#ffffff' : color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      rafId = requestAnimationFrame(draw);
    };
    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
    };
  }, [effect, intensity, color]);

  if (effect === 'none') return null;

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    />
  );
}
