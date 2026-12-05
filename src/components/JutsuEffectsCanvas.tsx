import { useEffect, useRef } from 'react';
import { ELEMENT_META, type Jutsu } from '../data/jutsus';

interface JutsuEffectsCanvasProps {
  activeJutsu: Jutsu | null;
  triggerId: number;
  onEffectEnd?: () => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  decay: number;
  color: string;
  angle: number;
  spin: number;
  extra?: number;
}

interface BoltSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
}

function generateLightningBolts(
  startX: number,
  startY: number,
  endX: number,
  endY: number,
  displacement: number,
  depth: number,
): BoltSegment[] {
  if (depth === 0) {
    return [{ x1: startX, y1: startY, x2: endX, y2: endY, width: 1.5 }];
  }
  const midX = (startX + endX) / 2 + (Math.random() - 0.5) * displacement;
  const midY = (startY + endY) / 2 + (Math.random() - 0.5) * displacement;
  const left = generateLightningBolts(startX, startY, midX, midY, displacement * 0.55, depth - 1);
  const right = generateLightningBolts(midX, midY, endX, endY, displacement * 0.55, depth - 1);
  const branches: BoltSegment[] = [];
  if (depth >= 2 && Math.random() > 0.45) {
    const branchEndX = midX + (Math.random() - 0.5) * displacement * 1.4;
    const branchEndY = midY + (Math.random() - 0.3) * displacement * 1.3;
    branches.push(
      ...generateLightningBolts(midX, midY, branchEndX, branchEndY, displacement * 0.4, depth - 2),
    );
  }
  return [...left, ...right, ...branches];
}

export function JutsuEffectsCanvas({
  activeJutsu,
  triggerId,
  onEffectEnd,
}: JutsuEffectsCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onEffectEndRef = useRef(onEffectEnd);
  onEffectEndRef.current = onEffectEnd;

  useEffect(() => {
    if (!activeJutsu || triggerId === 0) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const DURATION_MS = reducedMotion ? 1800 : 3400;
    const startTime = performance.now();
    let rafId = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(320, Math.floor(parent.clientWidth * dpr));
      canvas.height = Math.max(240, Math.floor(parent.clientHeight * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const width = canvas.parentElement?.clientWidth || 640;
    const height = canvas.parentElement?.clientHeight || 420;
    const cx = width / 2;
    const cy = height / 2;

    const particles: Particle[] = [];
    const variant = activeJutsu.vfxVariant;

    // Seed initial burst particles tailored to each Naruto jutsu
    const seedParticles = () => {
      if (variant === 'fireball' || variant === 'magma') {
        const count = reducedMotion ? 35 : 130;
        for (let i = 0; i < count; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = variant === 'magma' ? 1.5 + Math.random() * 5.5 : 1.2 + Math.random() * 6.5;
          particles.push({
            x: cx + (Math.random() - 0.5) * 40,
            y: variant === 'magma' ? height * 0.85 : cy + (Math.random() - 0.5) * 30,
            vx: Math.cos(angle) * speed,
            vy:
              variant === 'magma'
                ? -Math.abs(Math.sin(angle) * speed * 1.45) - 2
                : Math.sin(angle) * speed - 0.8,
            size: 10 + Math.random() * 28,
            alpha: 0.9,
            decay: 0.008 + Math.random() * 0.012,
            color:
              Math.random() > 0.45
                ? '#E85D22'
                : Math.random() > 0.3
                  ? '#F5B041'
                  : '#FFF3C4',
            angle: Math.random() * Math.PI * 2,
            spin: (Math.random() - 0.5) * 0.1,
          });
        }
      } else if (variant === 'tidal_wave' || variant === 'water_dragon' || variant === 'fog') {
        const count = reducedMotion ? 35 : 140;
        for (let i = 0; i < count; i++) {
          particles.push({
            x: variant === 'fog' ? Math.random() * width : -40 + Math.random() * (width * 0.3),
            y:
              variant === 'fog'
                ? Math.random() * height
                : height * 0.25 + Math.random() * (height * 0.65),
            vx: variant === 'fog' ? (Math.random() - 0.5) * 1.4 : 4 + Math.random() * 7.5,
            vy: variant === 'fog' ? (Math.random() - 0.5) * 0.5 : (Math.random() - 0.5) * 2.8,
            size: variant === 'fog' ? 42 + Math.random() * 65 : 8 + Math.random() * 24,
            alpha: variant === 'fog' ? 0.35 : 0.85,
            decay: variant === 'fog' ? 0.004 : 0.009,
            color:
              variant === 'fog'
                ? '#CBD5E1'
                : Math.random() > 0.35
                  ? '#0EA5E9'
                  : '#BAE6FD',
            angle: Math.random() * Math.PI * 2,
            spin: 0.04,
            extra: Math.random() * Math.PI * 2,
          });
        }
      } else if (variant === 'tornado' || variant === 'sandstorm') {
        const count = reducedMotion ? 40 : 150;
        for (let i = 0; i < count; i++) {
          const radius = 25 + Math.random() * Math.min(width, height) * 0.45;
          const ang = Math.random() * Math.PI * 2;
          particles.push({
            x: cx + Math.cos(ang) * radius,
            y: cy + Math.sin(ang) * radius * 0.65,
            vx: radius, // store orbit radius
            vy: 0.06 + Math.random() * 0.1, // store angular velocity
            size: variant === 'sandstorm' ? 3 + Math.random() * 7 : 6 + Math.random() * 14,
            alpha: 0.85,
            decay: 0.007,
            color:
              variant === 'sandstorm'
                ? Math.random() > 0.4
                  ? '#D9A441'
                  : '#FDE68A'
                : Math.random() > 0.4
                  ? '#34D399'
                  : '#D1FAE5',
            angle: ang,
            spin: (Math.random() - 0.5) * 3,
          });
        }
      } else if (variant === 'earth_wall') {
        const count = reducedMotion ? 30 : 95;
        for (let i = 0; i < count; i++) {
          particles.push({
            x: Math.random() * width,
            y: height + Math.random() * 40,
            vx: (Math.random() - 0.5) * 3.5,
            vy: -3.5 - Math.random() * 6.5,
            size: 8 + Math.random() * 18,
            alpha: 0.9,
            decay: 0.011,
            color: Math.random() > 0.4 ? '#A8824A' : '#6B563A',
            angle: Math.random() * Math.PI * 2,
            spin: (Math.random() - 0.5) * 0.15,
          });
        }
      } else if (variant === 'ice_shard') {
        const count = reducedMotion ? 30 : 90;
        for (let i = 0; i < count; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 4 + Math.random() * 8;
          particles.push({
            x: cx + (Math.random() - 0.5) * 80,
            y: cy + (Math.random() - 0.5) * 60,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            size: 12 + Math.random() * 24,
            alpha: 0.95,
            decay: 0.01,
            color: Math.random() > 0.4 ? '#7DD3FC' : '#F0F9FF',
            angle,
            spin: 0,
          });
        }
      } else if (variant === 'shadow_clone') {
        // Iconic symmetrical Naruto white smoke poof clouds
        const centers = [
          { x: cx, y: cy },
          { x: cx - width * 0.27, y: cy + 12 },
          { x: cx + width * 0.27, y: cy + 12 },
        ];
        for (const c of centers) {
          for (let i = 0; i < (reducedMotion ? 12 : 34); i++) {
            const ang = Math.random() * Math.PI * 2;
            const speed = 1 + Math.random() * 4.5;
            particles.push({
              x: c.x + (Math.random() - 0.5) * 20,
              y: c.y + (Math.random() - 0.5) * 20,
              vx: Math.cos(ang) * speed,
              vy: Math.sin(ang) * speed - 0.4,
              size: 18 + Math.random() * 34,
              alpha: 0.85,
              decay: 0.0085,
              color: Math.random() > 0.25 ? '#F5EFE6' : '#E3B45A',
              angle: ang,
              spin: 0.02,
            });
          }
        }
      } else {
        // Lightning sparks (thunderstorm / chidori)
        const count = reducedMotion ? 30 : 100;
        for (let i = 0; i < count; i++) {
          const ang = Math.random() * Math.PI * 2;
          const speed = 2.5 + Math.random() * 7.5;
          particles.push({
            x: cx,
            y: cy,
            vx: Math.cos(ang) * speed,
            vy: Math.sin(ang) * speed,
            size: 2.5 + Math.random() * 4.5,
            alpha: 1,
            decay: 0.016,
            color: Math.random() > 0.35 ? '#38BDF8' : '#F0F9FF',
            angle: ang,
            spin: 0,
          });
        }
      }
    };

    seedParticles();

    let lastBoltRefresh = 0;
    let currentBolts: BoltSegment[] = [];

    const drawFrame = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / DURATION_MS);
      const fadeOut = t > 0.78 ? 1 - (t - 0.78) / 0.22 : 1;

      ctx.clearRect(0, 0, width, height);

      // Ambient chakra radial flash
      const elemMeta = ELEMENT_META[activeJutsu.element];
      const flashAlpha = Math.max(0, 0.35 * (1 - t * 1.4)) * fadeOut;
      if (flashAlpha > 0.01) {
        const rad = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.max(width, height) * 0.65);
        rad.addColorStop(0, `${elemMeta.accentHex}70`);
        rad.addColorStop(0.55, `${elemMeta.accentHex}20`);
        rad.addColorStop(1, 'transparent');
        ctx.fillStyle = rad;
        ctx.fillRect(0, 0, width, height);
      }

      // Expanding chakra shockwave ring
      const ringRadius = 24 + t * Math.min(width, height) * 0.72;
      ctx.save();
      ctx.globalAlpha = Math.max(0, (1 - t) * 0.75);
      ctx.strokeStyle = elemMeta.secondaryHex;
      ctx.lineWidth = 3 * (1 - t * 0.7);
      ctx.beginPath();
      ctx.arc(cx, cy, ringRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Element-specific hero shapes
      if (variant === 'fireball' || variant === 'magma') {
        const coreScale = Math.sin(Math.min(1, t * 2.2) * Math.PI * 0.5);
        const coreR = (variant === 'fireball' ? 88 : 68) * coreScale * (1 + Math.sin(elapsed * 0.02) * 0.08);
        const coreY = variant === 'magma' ? height * 0.78 - t * 90 : cy;
        const grad = ctx.createRadialGradient(cx, coreY, 4, cx, coreY, Math.max(12, coreR));
        grad.addColorStop(0, '#FFFBEB');
        grad.addColorStop(0.35, '#F5B041');
        grad.addColorStop(0.75, '#E85D22');
        grad.addColorStop(1, 'transparent');
        ctx.save();
        ctx.globalAlpha = 0.92 * fadeOut;
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, coreY, Math.max(12, coreR), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (variant === 'thunderstorm' || variant === 'chidori') {
        if (now - lastBoltRefresh > 85) {
          lastBoltRefresh = now;
          currentBolts = [];
          const boltCount = variant === 'chidori' ? 7 : 5;
          for (let b = 0; b < boltCount; b++) {
            if (variant === 'chidori') {
              const ang = (b / boltCount) * Math.PI * 2 + Math.random() * 0.4;
              const dist = 120 + Math.random() * 140;
              currentBolts.push(
                ...generateLightningBolts(
                  cx,
                  cy,
                  cx + Math.cos(ang) * dist,
                  cy + Math.sin(ang) * dist,
                  42,
                  4,
                ),
              );
            } else {
              const startX = width * (0.15 + Math.random() * 0.7);
              const endX = startX + (Math.random() - 0.5) * 140;
              currentBolts.push(
                ...generateLightningBolts(startX, 0, endX, height * 0.92, 68, 4),
              );
            }
          }
        }
        ctx.save();
        ctx.globalAlpha = 0.95 * fadeOut;
        ctx.shadowColor = '#38BDF8';
        ctx.shadowBlur = 16;
        ctx.strokeStyle = '#E0F2FE';
        ctx.lineCap = 'round';
        for (const seg of currentBolts) {
          ctx.lineWidth = seg.width * 1.4;
          ctx.beginPath();
          ctx.moveTo(seg.x1, seg.y1);
          ctx.lineTo(seg.x2, seg.y2);
          ctx.stroke();
        }
        ctx.restore();
      } else if (variant === 'earth_wall') {
        // Rising basalt stone pillars
        const rise = Math.min(1, t * 2.4);
        const pillars = 7;
        const pillarW = width / pillars;
        ctx.save();
        ctx.globalAlpha = 0.88 * fadeOut;
        for (let i = 0; i < pillars; i++) {
          const hFactor = 0.32 + Math.sin(i * 1.7 + 0.5) * 0.14;
          const ph = height * hFactor * rise;
          const px = i * pillarW + 4;
          const py = height - ph;
          const g = ctx.createLinearGradient(px, py, px, height);
          g.addColorStop(0, '#8A6F47');
          g.addColorStop(0.35, '#4A3B28');
          g.addColorStop(1, '#1E1710');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(px, height);
          ctx.lineTo(px + 6, py + 12);
          ctx.lineTo(px + pillarW * 0.5, py);
          ctx.lineTo(px + pillarW - 10, py + 16);
          ctx.lineTo(px + pillarW - 4, height);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(217,164,65,0.45)';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
        ctx.restore();
      }

      // Update & draw particles
      for (const p of particles) {
        if (p.alpha <= 0.01) continue;

        if (variant === 'tornado' || variant === 'sandstorm') {
          p.angle += p.vy;
          const shrink = Math.max(0.25, 1 - t * 0.35);
          p.x = cx + Math.cos(p.angle) * p.vx * shrink;
          p.y = cy + Math.sin(p.angle) * p.vx * 0.45 * shrink + Math.sin(p.angle * 2) * 18;
        } else if (variant === 'earth_wall') {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.16; // gravity
        } else if (variant === 'water_dragon' || variant === 'tidal_wave') {
          p.x += p.vx;
          p.y += p.vy + Math.sin(elapsed * 0.012 + (p.extra ?? 0)) * 2.2;
          if (p.x > width + 40) p.x = -30;
        } else {
          p.x += p.vx;
          p.y += p.vy;
          p.vx *= 0.985;
          p.vy *= 0.985;
        }

        p.alpha = Math.max(0, p.alpha - p.decay * 0.65);

        ctx.save();
        ctx.globalAlpha = p.alpha * fadeOut;
        ctx.fillStyle = p.color;

        if (variant === 'ice_shard') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.angle);
          ctx.beginPath();
          ctx.moveTo(p.size, 0);
          ctx.lineTo(-p.size * 0.45, -p.size * 0.22);
          ctx.lineTo(-p.size * 0.45, p.size * 0.22);
          ctx.closePath();
          ctx.fill();
        } else if (variant === 'earth_wall') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.angle + elapsed * 0.005);
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.8);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (variant === 'fog' ? 1 : 0.65), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (elapsed < DURATION_MS) {
        rafId = window.requestAnimationFrame(drawFrame);
      } else {
        ctx.clearRect(0, 0, width, height);
        onEffectEndRef.current?.();
      }
    };

    rafId = window.requestAnimationFrame(drawFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [activeJutsu, triggerId]);

  if (!activeJutsu || triggerId === 0) {
    return null;
  }

  const elemMeta = ELEMENT_META[activeJutsu.element];

  return (
    <div
      className="pointer-events-none absolute inset-0 z-30 overflow-hidden"
      data-testid="jutsu-vfx-overlay"
      aria-live="assertive"
    >
      <canvas ref={canvasRef} className="h-full w-full" />
      <div className="animate-jutsu-banner absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
        <div className="rounded-xl border border-[#D9A441]/50 bg-[#0E0C0A]/86 px-7 py-5 shadow-2xl backdrop-blur-sm">
          <p
            className="font-kanji text-3xl font-black tracking-widest sm:text-4xl"
            style={{ color: elemMeta.accentHex }}
          >
            {activeJutsu.kanjiTitle}
          </p>
          <p className="mt-2 font-display text-xl font-bold text-[#FFF7EA] sm:text-2xl">
            {activeJutsu.name}
          </p>
          <p className="mt-1 text-xs font-medium text-[#D6C5AE]">
            Thi triển thành công · {elemMeta.label} · {activeJutsu.rank}
          </p>
        </div>
      </div>
    </div>
  );
}
