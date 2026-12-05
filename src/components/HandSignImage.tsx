import { useEffect, useState } from 'react';
import {
  HANDSIGNS_SHEET_URL,
  ZODIAC_BY_ID,
  ZODIAC_SIGNS,
  type ModelSignId,
} from '../data/zodiacSigns';

/**
 * Module-level cache of individually sliced hand sign data URLs from handsigns.png (794x969, 3 cols x 4 rows).
 * Slicing once into clean canvases removes the white gridlines between cells and loads in a single HTTP request.
 */
let slicedCache: Partial<Record<ModelSignId, string>> | null = null;
let slicePromise: Promise<Partial<Record<ModelSignId, string>>> | null = null;

function loadAndSliceSheet(): Promise<Partial<Record<ModelSignId, string>>> {
  if (slicedCache) return Promise.resolve(slicedCache);
  if (slicePromise) return slicePromise;

  slicePromise = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      try {
        const w = img.naturalWidth || 794;
        const h = img.naturalHeight || 969;
        // Exact 3 cols x 4 rows grid with ~11px white gutters between cells
        const colStep = w / 3;
        const rowStep = h / 4;
        const padX = Math.round(w * 0.012);
        const padY = Math.round(h * 0.012);

        const result: Partial<Record<ModelSignId, string>> = {};
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d', { willReadFrequently: true });

        if (ctx) {
          for (const sign of ZODIAC_SIGNS) {
            const { row, col } = sign.spriteCell;
            const sx = Math.round(col * colStep) + (col > 0 ? padX : 0);
            const sy = Math.round(row * rowStep) + (row > 0 ? padY : 0);
            const ex = Math.round((col + 1) * colStep) - (col < 2 ? padX : 0);
            const ey = Math.round((row + 1) * rowStep) - (row < 3 ? padY : 0);
            const sw = Math.max(20, ex - sx);
            const sh = Math.max(20, ey - sy);

            canvas.width = sw;
            canvas.height = sh;
            ctx.clearRect(0, 0, sw, sh);
            ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

            // Cleanly remove the baked-in white English label in the top-left corner
            // (located strictly inside x < 64% and y < 23%) while preserving warm skin tones.
            const imgData = ctx.getImageData(0, 0, sw, sh);
            const data = imgData.data;

            // Sample dark shirt color from top-right safe background area
            let bgR = 52;
            let bgG = 63;
            let bgB = 54;
            let sampleCount = 0;
            let sumR = 0;
            let sumG = 0;
            let sumB = 0;
            const sampleStartX = Math.floor(sw * 0.78);
            const sampleEndX = Math.floor(sw * 0.94);
            const sampleEndY = Math.floor(sh * 0.14);
            for (let y = 4; y < sampleEndY; y++) {
              for (let x = sampleStartX; x < sampleEndX; x++) {
                const idx = (y * sw + x) * 4;
                const r = data[idx];
                const g = data[idx + 1];
                const b = data[idx + 2];
                // Pick dark shirt pixels (avoid bright wall or skin)
                if (r < 120 && g < 130 && b < 120) {
                  sumR += r;
                  sumG += g;
                  sumB += b;
                  sampleCount++;
                }
              }
            }
            if (sampleCount > 15) {
              bgR = Math.round(sumR / sampleCount);
              bgG = Math.round(sumG / sampleCount);
              bgB = Math.round(sumB / sampleCount);
            }

            const zoneW = Math.floor(sw * 0.65);
            const zoneH = Math.floor(sh * 0.24);
            const mask = new Uint8Array(zoneW * zoneH);

            for (let y = 0; y < zoneH; y++) {
              for (let x = 0; x < zoneW; x++) {
                const idx = (y * sw + x) * 4;
                const r = data[idx];
                const g = data[idx + 1];
                const b = data[idx + 2];
                const maxC = Math.max(r, g, b);
                const minC = Math.min(r, g, b);
                const sat = maxC - minC;
                const luma = 0.299 * r + 0.587 * g + 0.114 * b;
                // Neutral bright pixels = white text or its gray anti-aliased edge (skin has higher r-b warmth)
                const isWarmSkin = r - b > 22 && r > g + 8;
                if (!isWarmSkin && luma > 105 && sat < 28) {
                  mask[y * zoneW + x] = 1;
                }
              }
            }

            // Dilate mask by 2px to catch anti-aliased text halos cleanly
            const dilated = new Uint8Array(mask);
            for (let y = 2; y < zoneH - 2; y++) {
              for (let x = 2; x < zoneW - 2; x++) {
                if (mask[y * zoneW + x]) {
                  for (let dy = -2; dy <= 2; dy++) {
                    for (let dx = -2; dx <= 2; dx++) {
                      const nx = x + dx;
                      const ny = y + dy;
                      const nIdx = (ny * sw + nx) * 4;
                      const nr = data[nIdx];
                      const ng = data[nIdx + 1];
                      const nb = data[nIdx + 2];
                      const isWarmSkin = nr - nb > 24 && nr > ng + 10;
                      if (!isWarmSkin) {
                        dilated[ny * zoneW + nx] = 1;
                      }
                    }
                  }
                }
              }
            }

            for (let y = 0; y < zoneH; y++) {
              for (let x = 0; x < zoneW; x++) {
                if (dilated[y * zoneW + x]) {
                  const idx = (y * sw + x) * 4;
                  // Subtle micro-variation so fill blends naturally with shirt fabric
                  const grain = ((x * 13 + y * 7) % 5) - 2;
                  data[idx] = Math.max(0, Math.min(255, bgR + grain));
                  data[idx + 1] = Math.max(0, Math.min(255, bgG + grain));
                  data[idx + 2] = Math.max(0, Math.min(255, bgB + grain));
                }
              }
            }

            ctx.putImageData(imgData, 0, 0);
            result[sign.id] = canvas.toDataURL('image/jpeg', 0.9);
          }
          slicedCache = result;
          resolve(result);
          return;
        }
      } catch {
        // Fallback to CSS sprite if canvas tainted
      }
      resolve({});
    };
    img.onerror = () => resolve({});
    img.src = HANDSIGNS_SHEET_URL;
  });

  return slicePromise;
}

interface HandSignImageProps {
  signId: ModelSignId;
  className?: string;
  showSealStamp?: boolean;
  compactStamp?: boolean;
}

export function HandSignImage({
  signId,
  className = 'w-full aspect-[4/3]',
  showSealStamp = true,
  compactStamp = false,
}: HandSignImageProps) {
  const sign = ZODIAC_BY_ID[signId];
  const [dataUrl, setDataUrl] = useState<string | null>(() => slicedCache?.[signId] ?? null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    if (slicedCache?.[signId]) {
      setDataUrl(slicedCache[signId]!);
      return;
    }
    loadAndSliceSheet().then((cache) => {
      if (!active) return;
      if (cache[signId]) {
        setDataUrl(cache[signId]!);
      } else {
        setFailed(true);
      }
    });
    return () => {
      active = false;
    };
  }, [signId]);

  const { row, col } = sign.spriteCell;
  const fallbackBgPosX = `${(col / 2) * 100}%`;
  const fallbackBgPosY = `${(row / 3) * 100}%`;

  return (
    <div
      className={`relative overflow-hidden bg-[#171411] select-none ${className}`}
      aria-label={`Ảnh minh họa cách để tay ấn ${sign.displayName}`}
    >
      {dataUrl ? (
        <img
          src={dataUrl}
          alt={`Cách để tay ấn ${sign.displayName} (${sign.japaneseLabel})`}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center"
          onError={() => setFailed(true)}
        />
      ) : !failed ? (
        <div
          className="h-full w-full bg-no-repeat"
          style={{
            backgroundImage: `url(${HANDSIGNS_SHEET_URL})`,
            backgroundSize: '306% 408%',
            backgroundPosition: `${fallbackBgPosX} ${fallbackBgPosY}`,
          }}
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#231D17] to-[#13100D] text-[#E6D5B8]">
          <span className="font-kanji text-4xl font-bold text-[#E85D22]">{sign.kanji}</span>
          <span className="mt-1 text-xs font-medium text-[#CBBBA3]">{sign.displayName}</span>
        </div>
      )}

      {/* Subtle warm dark scrim at top-left to cleanly replace the original English label with the 12 Zodiac Vietnamese seal */}
      {showSealStamp && (
        <div
          className={`pointer-events-none absolute top-0 left-0 flex items-center gap-1.5 rounded-br-lg bg-[#110E0B]/92 border-r border-b border-[#D9A441]/30 ${
            compactStamp ? 'px-2 py-1' : 'px-3 py-1.5'
          }`}
        >
          <span
            className={`font-kanji font-bold text-[#E85D22] leading-none ${
              compactStamp ? 'text-xs' : 'text-base'
            }`}
          >
            {sign.kanji}
          </span>
          <span
            className={`font-semibold tracking-tight text-[#F7EFE2] leading-none whitespace-nowrap ${
              compactStamp ? 'text-[11px]' : 'text-xs'
            }`}
          >
            {compactStamp ? sign.zodiacShort : sign.displayName}
          </span>
        </div>
      )}
    </div>
  );
}
