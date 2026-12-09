import { useEffect, useRef } from 'react';
import { ELEMENT_META, type Jutsu } from '../data/jutsus';
import { SMOKE_SPRITE_SETS } from '../data/vfxResources';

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
  kind?: 'dot' | 'ember' | 'smoke' | 'leaf' | 'rock' | 'needle' | 'foam';
}

interface BoltSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
}

interface SmokeBurstInstance {
  x: number;
  y: number;
  scale: number;
  delay: number;
  setIndex: number;
}

const ZODIAC_RING_KANJI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

// Shared in-memory cache of real anime smoke sprite frames (preloaded once)
let smokeImagesCache: HTMLImageElement[][] | null = null;

function getSmokeSpriteImages(): HTMLImageElement[][] {
  if (smokeImagesCache) return smokeImagesCache;
  if (typeof Image === 'undefined') return [];
  smokeImagesCache = SMOKE_SPRITE_SETS.map((urls) =>
    urls.map((url) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.referrerPolicy = 'no-referrer';
      img.src = url;
      return img;
    }),
  );
  return smokeImagesCache;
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
    return [{ x1: startX, y1: startY, x2: endX, y2: endY, width: 1.8 }];
  }
  const midX = (startX + endX) / 2 + (Math.random() - 0.5) * displacement;
  const midY = (startY + endY) / 2 + (Math.random() - 0.5) * displacement;
  const left = generateLightningBolts(startX, startY, midX, midY, displacement * 0.56, depth - 1);
  const right = generateLightningBolts(midX, midY, endX, endY, displacement * 0.56, depth - 1);
  const branches: BoltSegment[] = [];
  if (depth >= 2 && Math.random() > 0.38) {
    const branchEndX = midX + (Math.random() - 0.5) * displacement * 1.6;
    const branchEndY = midY + (Math.random() - 0.25) * displacement * 1.45;
    branches.push(
      ...generateLightningBolts(midX, midY, branchEndX, branchEndY, displacement * 0.42, depth - 2),
    );
  }
  return [...left, ...right, ...branches];
}

/** Draws manga/anime radial speed-lines around viewport edges during peak impact */
function drawAnimeSpeedLines(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  cx: number,
  cy: number,
  color: string,
  intensity: number,
  seedAngle: number,
): void {
  if (intensity <= 0.02) return;
  const maxR = Math.hypot(width, height) * 0.65;
  const innerR = Math.min(width, height) * 0.34;
  const lineCount = 44;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = color;

  for (let i = 0; i < lineCount; i++) {
    const angle = (i / lineCount) * Math.PI * 2 + seedAngle;
    const jitter = Math.sin(i * 19.7 + seedAngle * 11) * 0.5 + 0.5;
    const r0 = innerR + jitter * 70;
    ctx.globalAlpha = intensity * (0.14 + jitter * 0.28);
    ctx.lineWidth = 1 + jitter * 2.2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * r0, cy + Math.sin(angle) * r0);
    ctx.lineTo(cx + Math.cos(angle) * maxR, cy + Math.sin(angle) * maxR);
    ctx.stroke();
  }
  ctx.restore();
}

/** Draws rotating Naruto 12-Zodiac Chakra Sealing Formula Circle (封印陣) */
function drawShinobiSealCircle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  rotation: number,
  accentHex: string,
  secondaryHex: string,
  alpha: number,
): void {
  if (alpha <= 0.01 || radius < 10) return;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = alpha;

  // Outer glowing aura ring (fast double-stroke instead of expensive shadowBlur)
  ctx.save();
  ctx.rotate(rotation);
  ctx.strokeStyle = accentHex;
  ctx.globalAlpha = alpha * 0.32;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.globalAlpha = alpha;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.setLineDash([12, 8]);
  ctx.strokeStyle = secondaryHex;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.84, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // 12 Zodiac Kanji etched evenly around the formula ring
  ctx.fillStyle = secondaryHex;
  ctx.font = `900 ${Math.max(11, Math.round(radius * 0.13))}px "Noto Serif JP", serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < ZODIAC_RING_KANJI.length; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.save();
    ctx.rotate(a);
    ctx.translate(0, -radius * 0.92);
    ctx.fillText(ZODIAC_RING_KANJI[i], 0, 0);
    ctx.restore();
  }
  ctx.restore();

  // Counter-rotating inner triangle hexagram seal
  ctx.save();
  ctx.rotate(-rotation * 1.4);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 1.5;
  for (let tri = 0; tri < 2; tri++) {
    ctx.beginPath();
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + (tri * Math.PI) / 3;
      const px = Math.cos(a) * radius * 0.66;
      const py = Math.sin(a) * radius * 0.66;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();

  ctx.restore();
}

/** Draws a stylized shinobi clone silhouette emerging behind smoke */
function drawShinobiSilhouette(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  alpha: number,
): void {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#FFF7EA';

  // Head + spiky hair silhouette
  ctx.beginPath();
  ctx.arc(0, -34, 15, 0, Math.PI * 2);
  ctx.fill();
  // Headband tails fluttering right
  ctx.beginPath();
  ctx.moveTo(12, -37);
  ctx.quadraticCurveTo(32, -43, 44, -33);
  ctx.quadraticCurveTo(28, -33, 12, -31);
  ctx.fill();
  // Shoulders & shinobi cloak torso
  ctx.beginPath();
  ctx.moveTo(-24, 24);
  ctx.quadraticCurveTo(-20, -14, -8, -17);
  ctx.lineTo(8, -17);
  ctx.quadraticCurveTo(20, -14, 24, 24);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function JutsuEffectsCanvas({
  activeJutsu,
  triggerId,
  onEffectEnd,
}: JutsuEffectsCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onEffectEndRef = useRef(onEffectEnd);
  onEffectEndRef.current = onEffectEnd;

  // Preload real anime smoke PNG sprites once on mount
  useEffect(() => {
    getSmokeSpriteImages();
  }, []);

  useEffect(() => {
    if (!activeJutsu || triggerId === 0) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const DURATION_MS = reducedMotion ? 1900 : 3600;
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
    const smokeSprites = getSmokeSpriteImages();

    // Smoke bursts for Shadow Clone (5 symmetrical anime puffs)
    const smokeBursts: SmokeBurstInstance[] =
      variant === 'shadow_clone'
        ? [
            { x: cx, y: cy, scale: 1.45, delay: 0.0, setIndex: 0 },
            { x: cx - width * 0.28, y: cy + 16, scale: 1.25, delay: 0.08, setIndex: 1 },
            { x: cx + width * 0.28, y: cy + 16, scale: 1.25, delay: 0.08, setIndex: 2 },
            { x: cx - width * 0.15, y: cy - 34, scale: 1.05, delay: 0.16, setIndex: 2 },
            { x: cx + width * 0.15, y: cy - 34, scale: 1.05, delay: 0.16, setIndex: 1 },
          ]
        : [];

    const seedParticles = () => {
      if (variant === 'fireball' || variant === 'magma') {
        const count = reducedMotion ? 45 : 190;
        for (let i = 0; i < count; i++) {
          const angle = Math.random() * Math.PI * 2;
          const isEmber = i % 3 === 0;
          const speed = isEmber
            ? 2.2 + Math.random() * 8.5
            : variant === 'magma'
              ? 1.6 + Math.random() * 6.2
              : 1.4 + Math.random() * 6.8;
          particles.push({
            x: cx + (Math.random() - 0.5) * (variant === 'magma' ? width * 0.7 : 48),
            y: variant === 'magma' ? height * 0.92 : cy + (Math.random() - 0.5) * 36,
            vx: Math.cos(angle) * speed,
            vy:
              variant === 'magma'
                ? -Math.abs(Math.sin(angle) * speed * 1.55) - 2.6
                : Math.sin(angle) * speed - 1.1,
            size: isEmber ? 2.5 + Math.random() * 4.5 : 14 + Math.random() * 32,
            alpha: isEmber ? 1 : 0.85,
            decay: isEmber ? 0.009 : 0.0075 + Math.random() * 0.01,
            color: isEmber
              ? '#FEF08A'
              : Math.random() > 0.55
                ? '#EA580C'
                : Math.random() > 0.35
                  ? '#F59E0B'
                  : '#DC2626',
            angle: Math.random() * Math.PI * 2,
            spin: (Math.random() - 0.5) * 0.12,
            kind: isEmber ? 'ember' : 'dot',
          });
        }
      } else if (variant === 'tidal_wave' || variant === 'water_dragon' || variant === 'fog') {
        const count = reducedMotion ? 45 : 185;
        for (let i = 0; i < count; i++) {
          const isFoam = i % 3 === 0;
          particles.push({
            x: variant === 'fog' ? Math.random() * width : -60 + Math.random() * (width * 0.4),
            y:
              variant === 'fog'
                ? Math.random() * height
                : height * 0.2 + Math.random() * (height * 0.7),
            vx: variant === 'fog' ? (Math.random() - 0.5) * 1.6 : 4.5 + Math.random() * 8.5,
            vy: variant === 'fog' ? (Math.random() - 0.5) * 0.5 : (Math.random() - 0.5) * 3.2,
            size: variant === 'fog' ? 52 + Math.random() * 82 : isFoam ? 5 + Math.random() * 11 : 12 + Math.random() * 26,
            alpha: variant === 'fog' ? 0.38 : isFoam ? 0.92 : 0.8,
            decay: variant === 'fog' ? 0.003 : 0.0075,
            color:
              variant === 'fog'
                ? Math.random() > 0.3 ? '#CBD5E1' : '#94A3B8'
                : isFoam
                  ? '#F0F9FF'
                  : Math.random() > 0.4
                    ? '#0284C7'
                    : '#38BDF8',
            angle: Math.random() * Math.PI * 2,
            spin: 0.04,
            extra: Math.random() * Math.PI * 2,
            kind: isFoam ? 'foam' : 'dot',
          });
        }
      } else if (variant === 'tornado' || variant === 'sandstorm') {
        const count = reducedMotion ? 50 : 195;
        for (let i = 0; i < count; i++) {
          const radius = 20 + Math.random() * Math.min(width, height) * 0.52;
          const ang = Math.random() * Math.PI * 2;
          const isLeaf = variant === 'tornado' && i % 5 === 0;
          particles.push({
            x: cx + Math.cos(ang) * radius,
            y: cy + Math.sin(ang) * radius * 0.65,
            vx: radius,
            vy: (variant === 'sandstorm' ? 0.09 : 0.08) + Math.random() * 0.12,
            size: isLeaf ? 9 + Math.random() * 7 : variant === 'sandstorm' ? 3 + Math.random() * 8 : 6 + Math.random() * 14,
            alpha: 0.9,
            decay: 0.006,
            color: isLeaf
              ? '#6EE7B7'
              : variant === 'sandstorm'
                ? Math.random() > 0.45 ? '#D9A441' : '#FDE68A'
                : Math.random() > 0.4 ? '#10B981' : '#A7F3D0',
            angle: ang,
            spin: (Math.random() - 0.5) * 0.2,
            extra: (Math.random() - 0.5) * height * 0.72,
            kind: isLeaf ? 'leaf' : 'dot',
          });
        }
      } else if (variant === 'earth_wall') {
        const count = reducedMotion ? 40 : 135;
        for (let i = 0; i < count; i++) {
          const isDust = i % 3 === 0;
          particles.push({
            x: Math.random() * width,
            y: height + Math.random() * 35,
            vx: (Math.random() - 0.5) * 4.5,
            vy: isDust ? -2.2 - Math.random() * 3.5 : -4.5 - Math.random() * 8.5,
            size: isDust ? 22 + Math.random() * 34 : 7 + Math.random() * 17,
            alpha: isDust ? 0.52 : 0.95,
            decay: isDust ? 0.008 : 0.01,
            color: isDust ? '#9C8260' : Math.random() > 0.4 ? '#B68F52' : '#5E4B32',
            angle: Math.random() * Math.PI * 2,
            spin: (Math.random() - 0.5) * 0.18,
            kind: isDust ? 'smoke' : 'rock',
          });
        }
      } else if (variant === 'ice_shard') {
        const count = reducedMotion ? 40 : 120;
        for (let i = 0; i < count; i++) {
          // Haku crystal mirror inward needle barrage from perimeter toward center
          const perimAngle = Math.random() * Math.PI * 2;
          const startR = Math.max(width, height) * 0.48;
          const sx = cx + Math.cos(perimAngle) * startR;
          const sy = cy + Math.sin(perimAngle) * startR * 0.72;
          const aimAngle = Math.atan2(cy - sy + (Math.random() - 0.5) * 90, cx - sx + (Math.random() - 0.5) * 90);
          const speed = 7 + Math.random() * 9.5;
          particles.push({
            x: sx,
            y: sy,
            vx: Math.cos(aimAngle) * speed,
            vy: Math.sin(aimAngle) * speed,
            size: 14 + Math.random() * 24,
            alpha: 0.96,
            decay: 0.0085,
            color: Math.random() > 0.35 ? '#7DD3FC' : '#F8FAFC',
            angle: aimAngle,
            spin: 0,
            kind: 'needle',
          });
        }
      } else if (variant === 'shadow_clone') {
        // Crisp golden chakra sparks orbiting the 5 real anime smoke PNG sprite bursts
        for (const burst of smokeBursts) {
          for (let i = 0; i < (reducedMotion ? 8 : 16); i++) {
            const ang = Math.random() * Math.PI * 2;
            const speed = 1.8 + Math.random() * 5.8;
            particles.push({
              x: burst.x + (Math.random() - 0.5) * 20,
              y: burst.y + (Math.random() - 0.5) * 20,
              vx: Math.cos(ang) * speed,
              vy: Math.sin(ang) * speed - 0.8,
              size: 2.5 + Math.random() * 4.5,
              alpha: 0.92,
              decay: 0.011,
              color: i % 2 === 0 ? '#FBBF24' : '#FEF3C7',
              angle: ang,
              spin: 0.04,
              kind: 'ember',
            });
          }
        }
      } else {
        // High-voltage Chidori / Thunderstorm electric sparks
        const count = reducedMotion ? 40 : 145;
        for (let i = 0; i < count; i++) {
          const ang = Math.random() * Math.PI * 2;
          const speed = 3 + Math.random() * 10;
          particles.push({
            x: cx + (Math.random() - 0.5) * 24,
            y: cy + (Math.random() - 0.5) * 24,
            vx: Math.cos(ang) * speed,
            vy: Math.sin(ang) * speed,
            size: 2 + Math.random() * 4.5,
            alpha: 1,
            decay: 0.014,
            color: Math.random() > 0.35 ? '#38BDF8' : '#FFFFFF',
            angle: ang,
            spin: 0,
            kind: 'ember',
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

      const elemMeta = ELEMENT_META[activeJutsu.element];

      // 1. Anime Impact White/Elemental Strobe Flash on Initial Cast
      if (t < 0.12 && !reducedMotion) {
        const strobe = (1 - t / 0.12) * (variant === 'chidori' || variant === 'thunderstorm' ? 0.55 : 0.34);
        ctx.fillStyle = `rgba(255, 250, 240, ${strobe})`;
        ctx.fillRect(0, 0, width, height);
      }

      // 2. Ambient Elemental Aura Vignette
      const auraAlpha = Math.max(0, 0.44 * (1 - t * 0.85)) * fadeOut;
      if (auraAlpha > 0.01) {
        const rad = ctx.createRadialGradient(cx, cy, 12, cx, cy, Math.max(width, height) * 0.72);
        rad.addColorStop(0, `${elemMeta.accentHex}88`);
        rad.addColorStop(0.5, `${elemMeta.accentHex}26`);
        rad.addColorStop(1, 'transparent');
        ctx.fillStyle = rad;
        ctx.fillRect(0, 0, width, height);
      }

      // 3. Manga/Anime Concentric Speed-Lines during peak action
      if (!reducedMotion && t > 0.04 && t < 0.78) {
        const linePeak = Math.sin(((t - 0.04) / 0.74) * Math.PI);
        drawAnimeSpeedLines(
          ctx,
          width,
          height,
          cx,
          cy,
          elemMeta.secondaryHex,
          linePeak * 0.75,
          elapsed * 0.0007,
        );
      }

      // 4. Rotating 12-Zodiac Chakra Sealing Formula Circle (封印陣)
      const sealProgress = Math.min(1, t * 2.1);
      const sealRadius = Math.min(width, height) * (0.16 + sealProgress * 0.38);
      const sealAlpha = Math.sin(Math.min(1, t * 1.45) * Math.PI) * 0.72 * fadeOut;
      drawShinobiSealCircle(
        ctx,
        cx,
        cy,
        sealRadius,
        elapsed * 0.0014,
        elemMeta.accentHex,
        elemMeta.secondaryHex,
        sealAlpha,
      );

      // 5. Dual Expanding Chakra Shockwave Rings
      for (let rIdx = 0; rIdx < 2; rIdx++) {
        const delayedT = Math.max(0, t - rIdx * 0.1);
        if (delayedT <= 0) continue;
        const ringR = 20 + delayedT * Math.min(width, height) * (0.78 + rIdx * 0.16);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.max(0, (1 - delayedT * 1.15) * 0.75);
        ctx.strokeStyle = rIdx === 0 ? elemMeta.secondaryHex : elemMeta.accentHex;
        ctx.lineWidth = (4 - rIdx * 1.5) * (1 - delayedT * 0.65);
        ctx.beginPath();
        ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 6. Bespoke Anime Hero Layer per Jutsu Variant
      if (variant === 'fireball' || variant === 'magma') {
        const coreScale = Math.sin(Math.min(1, t * 2.3) * Math.PI * 0.5);
        const pulse = 1 + Math.sin(elapsed * 0.024) * 0.09;
        const coreR = (variant === 'fireball' ? 112 : 80) * coreScale * pulse;
        const coreY = variant === 'magma' ? height * 0.8 - t * 105 : cy;

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.95 * fadeOut;

        // Swirling flame corona lobes around the fireball
        for (let lobe = 0; lobe < 7; lobe++) {
          const la = (lobe / 7) * Math.PI * 2 + elapsed * 0.0055;
          const lx = cx + Math.cos(la) * coreR * 0.42;
          const ly = coreY + Math.sin(la) * coreR * 0.36;
          const lg = ctx.createRadialGradient(lx, ly, 4, lx, ly, Math.max(18, coreR * 0.82));
          lg.addColorStop(0, '#FEF08A');
          lg.addColorStop(0.35, '#F97316');
          lg.addColorStop(0.72, '#DC2626');
          lg.addColorStop(1, 'transparent');
          ctx.fillStyle = lg;
          ctx.beginPath();
          ctx.arc(lx, ly, Math.max(18, coreR * 0.82), 0, Math.PI * 2);
          ctx.fill();
        }

        // Blinding white-gold center core
        const coreGrad = ctx.createRadialGradient(cx, coreY, 4, cx, coreY, Math.max(16, coreR));
        coreGrad.addColorStop(0, '#FFFFFF');
        coreGrad.addColorStop(0.28, '#FEF08A');
        coreGrad.addColorStop(0.62, '#EA580C');
        coreGrad.addColorStop(1, 'transparent');
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.arc(cx, coreY, Math.max(16, coreR), 0, Math.PI * 2);
        ctx.fill();

        if (variant === 'magma') {
          // Glowing lava cracks along the bottom ground (fast 2-pass glow)
          for (let pass = 0; pass < 2; pass++) {
            ctx.strokeStyle = pass === 0 ? 'rgba(239, 68, 68, 0.55)' : '#FDBA74';
            ctx.lineWidth = pass === 0 ? 10 : 3.5;
            for (let c = 0; c < 5; c++) {
              const bx = width * (0.12 + c * 0.19);
              ctx.beginPath();
              ctx.moveTo(bx, height);
              ctx.lineTo(bx + 18, height - 34 * coreScale);
              ctx.lineTo(bx - 12, height - 68 * coreScale);
              ctx.stroke();
            }
          }
        }
        ctx.restore();
      } else if (variant === 'thunderstorm' || variant === 'chidori') {
        if (now - lastBoltRefresh > 65) {
          lastBoltRefresh = now;
          currentBolts = [];
          const boltCount = variant === 'chidori' ? 11 : 7;
          for (let b = 0; b < boltCount; b++) {
            if (variant === 'chidori') {
              const ang = (b / boltCount) * Math.PI * 2 + Math.random() * 0.55;
              const dist = 135 + Math.random() * 185;
              currentBolts.push(
                ...generateLightningBolts(
                  cx,
                  cy,
                  cx + Math.cos(ang) * dist,
                  cy + Math.sin(ang) * dist,
                  48,
                  4,
                ),
              );
            } else {
              const startX = width * (0.1 + Math.random() * 0.8);
              const endX = startX + (Math.random() - 0.5) * 165;
              currentBolts.push(
                ...generateLightningBolts(startX, 0, endX, height * 0.96, 76, 4),
              );
            }
          }
        }

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        if (variant === 'chidori') {
          // Iconic blinding blue-white Chidori orb core in the palm
          const chidoriR = 62 + Math.sin(elapsed * 0.045) * 14;
          const cg = ctx.createRadialGradient(cx, cy, 4, cx, cy, chidoriR * 1.9);
          cg.addColorStop(0, '#FFFFFF');
          cg.addColorStop(0.28, '#BAE6FD');
          cg.addColorStop(0.6, '#0284C7');
          cg.addColorStop(1, 'transparent');
          ctx.globalAlpha = 0.95 * fadeOut;
          ctx.fillStyle = cg;
          ctx.beginPath();
          ctx.arc(cx, cy, chidoriR * 1.9, 0, Math.PI * 2);
          ctx.fill();
        }

        // Wide atmospheric blue plasma aura pass (zero shadowBlur overhead)
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#0EA5E9';
        ctx.globalAlpha = 0.28 * fadeOut;
        ctx.beginPath();
        for (const seg of currentBolts) {
          ctx.moveTo(seg.x1, seg.y1);
          ctx.lineTo(seg.x2, seg.y2);
        }
        ctx.lineWidth = 11;
        ctx.stroke();

        // Mid cyan electric arc pass
        ctx.globalAlpha = 0.72 * fadeOut;
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 4.6;
        ctx.stroke();

        // Crisp white-hot lightning core pass
        ctx.globalAlpha = 0.98 * fadeOut;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.restore();
      } else if (variant === 'water_dragon') {
        // Coiling translucent Suiton Water Dragon sweeping across the stage
        const headX = -80 + t * (width + 260);
        const bodySegs = 28;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let s = bodySegs; s >= 0; s--) {
          const sx = headX - s * 16;
          if (sx < -60 || sx > width + 60) continue;
          const sy = cy + Math.sin(sx * 0.018 - elapsed * 0.008) * (height * 0.2);
          const segR = (1 - s / (bodySegs + 6)) * 34 + 8;
          const wg = ctx.createRadialGradient(sx, sy, 2, sx, sy, segR);
          wg.addColorStop(0, s < 3 ? '#F0F9FF' : '#7DD3FC');
          wg.addColorStop(0.55, '#0284C7');
          wg.addColorStop(1, 'transparent');
          ctx.globalAlpha = (0.78 - (s / bodySegs) * 0.45) * fadeOut;
          ctx.fillStyle = wg;
          ctx.beginPath();
          ctx.arc(sx, sy, segR, 0, Math.PI * 2);
          ctx.fill();
        }
        // Glowing white dragon eyes & crest at head
        const headY = cy + Math.sin(headX * 0.018 - elapsed * 0.008) * (height * 0.2);
        if (headX > -40 && headX < width + 40) {
          ctx.globalAlpha = 0.45 * fadeOut;
          ctx.fillStyle = '#38BDF8';
          ctx.beginPath();
          ctx.arc(headX + 8, headY - 8, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 0.96 * fadeOut;
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(headX + 8, headY - 8, 5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else if (variant === 'tidal_wave') {
        // Surging curling ocean wave wall sweeping left-to-right
        const waveFront = -60 + Math.min(1.2, t * 1.45) * (width + 120);
        ctx.save();
        const wg = ctx.createLinearGradient(0, height * 0.2, 0, height);
        wg.addColorStop(0, 'rgba(186, 230, 253, 0.85)');
        wg.addColorStop(0.35, 'rgba(14, 165, 233, 0.72)');
        wg.addColorStop(1, 'rgba(3, 105, 161, 0.9)');
        ctx.globalAlpha = 0.82 * fadeOut;
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.moveTo(0, height);
        ctx.lineTo(0, height * 0.48);
        for (let x = 0; x <= Math.min(width, waveFront); x += 20) {
          const crest = Math.sin(x * 0.022 - elapsed * 0.012) * 22;
          const rise = Math.max(0, 1 - (waveFront - x) / 140) * 65;
          ctx.lineTo(x, height * 0.46 + crest - rise);
        }
        ctx.lineTo(Math.min(width, waveFront), height);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else if (variant === 'tornado' || variant === 'sandstorm') {
        // Spiraling anime wind-blade ribbon arcs / desert sand bands
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const ribbons = 10;
        for (let r = 0; r < ribbons; r++) {
          const yOff = (r / ribbons - 0.5) * height * 0.76;
          const rx = (0.18 + (1 - Math.abs(yOff) / (height * 0.5)) * 0.34) * width;
          const rot = elapsed * 0.011 + r * 0.9;
          ctx.strokeStyle = variant === 'sandstorm' ? '#F5B041' : '#34D399';
          ctx.globalAlpha = (0.35 + (r % 3) * 0.14) * fadeOut;
          ctx.lineWidth = variant === 'sandstorm' ? 4 : 2.8;
          ctx.beginPath();
          ctx.ellipse(cx, cy + yOff, rx, 18 + (r % 3) * 8, 0, rot, rot + Math.PI * 1.15);
          ctx.stroke();
        }
        ctx.restore();
      } else if (variant === 'earth_wall') {
        // Rising Doton basalt monolith wall with glowing chakra fissure cracks
        const rise = Math.min(1, t * 2.5);
        const pillars = 7;
        const pillarW = width / pillars;
        ctx.save();
        ctx.globalAlpha = 0.92 * fadeOut;
        for (let i = 0; i < pillars; i++) {
          const hFactor = 0.36 + Math.sin(i * 1.7 + 0.5) * 0.15;
          const ph = height * hFactor * rise;
          const px = i * pillarW + 3;
          const py = height - ph;
          const g = ctx.createLinearGradient(px, py, px, height);
          g.addColorStop(0, '#9E7F52');
          g.addColorStop(0.32, '#53412B');
          g.addColorStop(1, '#1A140D');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(px, height);
          ctx.lineTo(px + 6, py + 14);
          ctx.lineTo(px + pillarW * 0.5, py);
          ctx.lineTo(px + pillarW - 10, py + 16);
          ctx.lineTo(px + pillarW - 3, height);
          ctx.closePath();
          ctx.fill();

          // Glowing golden earth-chakra relief cracks
          ctx.strokeStyle = 'rgba(245, 190, 82, 0.65)';
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(px + pillarW * 0.5, py + 18);
          ctx.lineTo(px + pillarW * 0.42, py + ph * 0.52);
          ctx.lineTo(px + pillarW * 0.56, py + ph * 0.8);
          ctx.stroke();
        }
        ctx.restore();
      } else if (variant === 'ice_shard') {
        // Haku-style Crystal Ice Mirrors (魔鏡氷晶) encircling the stage
        const mirrorCount = 6;
        const appear = Math.min(1, t * 3);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let m = 0; m < mirrorCount; m++) {
          const ang = (m / mirrorCount) * Math.PI * 2 + 0.35;
          const mx = cx + Math.cos(ang) * width * 0.36;
          const my = cy + Math.sin(ang) * height * 0.34;
          ctx.save();
          ctx.translate(mx, my);
          ctx.rotate(ang + Math.PI / 2);
          ctx.globalAlpha = 0.68 * appear * fadeOut;
          const mg = ctx.createLinearGradient(-22, -42, 22, 42);
          mg.addColorStop(0, 'rgba(224, 242, 254, 0.85)');
          mg.addColorStop(0.5, 'rgba(56, 189, 248, 0.45)');
          mg.addColorStop(1, 'rgba(186, 230, 253, 0.85)');
          ctx.fillStyle = mg;
          ctx.strokeStyle = '#E0F2FE';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(0, -42 * appear);
          ctx.lineTo(24 * appear, -22 * appear);
          ctx.lineTo(24 * appear, 22 * appear);
          ctx.lineTo(0, 42 * appear);
          ctx.lineTo(-24 * appear, 22 * appear);
          ctx.lineTo(-24 * appear, -22 * appear);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      } else if (variant === 'shadow_clone') {
        // Emerging glowing clone silhouettes + real multi-frame Naruto smoke PNG sprites!
        const cloneAlpha = t > 0.16 && t < 0.86 ? Math.sin(((t - 0.16) / 0.7) * Math.PI) * 0.65 : 0;
        drawShinobiSilhouette(ctx, cx - width * 0.27, cy + 28, 1.05, cloneAlpha);
        drawShinobiSilhouette(ctx, cx + width * 0.27, cy + 28, 1.05, cloneAlpha);

        for (const burst of smokeBursts) {
          const localT = (t - burst.delay) / 0.58;
          if (localT < 0 || localT > 1.05) continue;
          const set = smokeSprites[burst.setIndex];
          const frameIndex = Math.min(4, Math.floor(Math.min(0.99, localT) * 5));
          const sprite = set?.[frameIndex];
          const burstAlpha = localT < 0.75 ? 0.92 : Math.max(0, (1.05 - localT) / 0.3);
          const drawSize = (130 + localT * 95) * burst.scale;

          if (sprite && sprite.complete && sprite.naturalWidth > 0) {
            ctx.save();
            ctx.globalAlpha = burstAlpha * fadeOut;
            ctx.drawImage(
              sprite,
              burst.x - drawSize / 2,
              burst.y - drawSize / 2,
              drawSize,
              drawSize,
            );
            ctx.restore();
          } else {
            // Soft radial-gradient cloud fallback if CDN sprite is still decoding
            ctx.save();
            const sg = ctx.createRadialGradient(
              burst.x,
              burst.y,
              drawSize * 0.08,
              burst.x,
              burst.y,
              drawSize * 0.48,
            );
            sg.addColorStop(0, 'rgba(255, 250, 242, 0.85)');
            sg.addColorStop(0.6, 'rgba(226, 218, 206, 0.45)');
            sg.addColorStop(1, 'transparent');
            ctx.globalAlpha = burstAlpha * fadeOut;
            ctx.fillStyle = sg;
            ctx.beginPath();
            ctx.arc(burst.x, burst.y, drawSize * 0.48, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
      }

      // 7. Update & Draw Particles (with additive glow for energy/embers)
      for (const p of particles) {
        if (p.alpha <= 0.01) continue;

        if (variant === 'tornado' || variant === 'sandstorm') {
          p.angle += p.vy;
          const shrink = Math.max(0.28, 1 - t * 0.32);
          p.x = cx + Math.cos(p.angle) * p.vx * shrink;
          p.y = cy + (p.extra ?? 0) * shrink + Math.sin(p.angle * 2) * 18;
        } else if (variant === 'earth_wall') {
          p.x += p.vx;
          p.y += p.vy;
          if (p.kind === 'rock') p.vy += 0.2;
        } else if (variant === 'water_dragon' || variant === 'tidal_wave') {
          p.x += p.vx;
          p.y += p.vy + Math.sin(elapsed * 0.014 + (p.extra ?? 0)) * 2.5;
          if (p.x > width + 50) p.x = -35;
        } else {
          p.x += p.vx;
          p.y += p.vy;
          p.vx *= 0.986;
          p.vy *= 0.986;
        }

        p.alpha = Math.max(0, p.alpha - p.decay * 0.62);

        ctx.save();
        if (p.kind === 'ember' || variant === 'fireball' || variant === 'chidori') {
          ctx.globalCompositeOperation = 'lighter';
        }
        ctx.globalAlpha = p.alpha * fadeOut;
        ctx.fillStyle = p.color;

        if (p.kind === 'needle') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.angle);
          ctx.beginPath();
          ctx.moveTo(p.size, 0);
          ctx.lineTo(-p.size * 0.55, -p.size * 0.16);
          ctx.lineTo(-p.size * 0.55, p.size * 0.16);
          ctx.closePath();
          ctx.fill();
        } else if (p.kind === 'rock') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.angle + elapsed * 0.006);
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.8);
        } else if (p.kind === 'leaf') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.angle + elapsed * 0.01);
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * 0.42, 0, 0, Math.PI * 2);
          ctx.fill();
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
      key={triggerId}
      className="animate-jutsu-shake pointer-events-none absolute inset-0 z-30 overflow-hidden"
      data-testid="jutsu-vfx-overlay"
      aria-live="assertive"
    >
      <canvas ref={canvasRef} className="h-full w-full" />

      {/* Naruto Anime Sumi-e Cut-In Calligraphy Banner */}
      <div className="animate-jutsu-banner absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
        <div
          className="relative w-full max-w-xl rounded-sm border-y-2 bg-gradient-to-r from-[#090706]/25 via-[#090706]/90 to-[#090706]/25 px-6 py-4 backdrop-blur-[3px]"
          style={{ borderColor: `${elemMeta.accentHex}DD` }}
        >
          <p
            className="font-kanji text-3xl font-black tracking-[0.18em] sm:text-5xl"
            style={{
              color: elemMeta.secondaryHex,
              textShadow: `0 0 18px ${elemMeta.accentHex}, 0 3px 12px #000`,
            }}
          >
            {activeJutsu.kanjiTitle}
          </p>
          <p className="mt-1.5 font-display text-lg font-extrabold tracking-wide text-[#FFF7EA] sm:text-2xl drop-shadow-[0_2px_10px_rgba(0,0,0,1)]">
            {activeJutsu.name}
          </p>
          <p className="mt-1 text-xs font-semibold tracking-wider text-[#F2D194]">
            {elemMeta.label} · {activeJutsu.rank}
          </p>
        </div>
      </div>
    </div>
  );
}
