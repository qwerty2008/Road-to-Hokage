import type { RefObject } from 'react';
import { AlertCircle, Camera, CheckCircle2, Hand, SlidersHorizontal } from 'lucide-react';
import { ELEMENT_META, type Jutsu } from '../data/jutsus';
import { ZODIAC_BY_ID, ZODIAC_SIGNS, type ModelSignId } from '../data/zodiacSigns';
import type { RejectionReason } from '../engine/recognitionState';
import { JutsuEffectsCanvas } from './JutsuEffectsCanvas';
import { DOJO_BACKDROP_URL } from '../utils/localAssets';

export interface LiveDetectionSnapshot {
  hasHand: boolean;
  detectedSign: ModelSignId | null;
  confidence: number;
  topPredictions: Array<{ signId: ModelSignId; probability: number }>;
  isTargetMatched: boolean;
  holdProgress: number;
  remainingSeconds: number;
  rejectionReason: RejectionReason;
}

export interface SealLockBurst {
  id: number;
  kanji: string;
  zodiacShort: string;
  japaneseLabel: string;
}

interface CameraDojoStageProps {
  activeJutsu: Jutsu;
  customPracticeSign: ModelSignId | null;
  targetSignId: ModelSignId;
  cameraActive: boolean;
  cameraLoading: boolean;
  loadingStatus: string;
  cameraError: string | null;
  simulationMode: boolean;
  simulatedSign: ModelSignId | null;
  simulatedConfidence: number;
  liveDetection: LiveDetectionSnapshot;
  recentLockBurst: SealLockBurst | null;
  vfxJutsu: Jutsu | null;
  vfxTriggerId: number;
  videoRef: RefObject<HTMLVideoElement | null>;
  overlayCanvasRef: RefObject<HTMLCanvasElement | null>;
  onStartCamera: () => void;
  onToggleSimulationMode: () => void;
  onSelectSimulatedSign: (signId: ModelSignId | null) => void;
  onChangeSimulatedConfidence: (confidence: number) => void;
  onEffectEnd: () => void;
}

export function CameraDojoStage({
  activeJutsu,
  customPracticeSign,
  targetSignId,
  cameraActive,
  cameraLoading,
  loadingStatus,
  cameraError,
  simulationMode,
  simulatedSign,
  simulatedConfidence,
  liveDetection,
  recentLockBurst,
  vfxJutsu,
  vfxTriggerId,
  videoRef,
  overlayCanvasRef,
  onStartCamera,
  onToggleSimulationMode,
  onSelectSimulatedSign,
  onChangeSimulatedConfidence,
  onEffectEnd,
}: CameraDojoStageProps) {
  const targetSign = ZODIAC_BY_ID[targetSignId];
  const detectedSignMeta = liveDetection.detectedSign
    ? ZODIAC_BY_ID[liveDetection.detectedSign]
    : null;
  const elemMeta = ELEMENT_META[activeJutsu.element];

  const isPlayingVfx = vfxTriggerId > 0 && vfxJutsu !== null;
  const confidencePercent = isPlayingVfx ? 100 : Math.round(liveDetection.confidence * 100);
  const passesThreshold = isPlayingVfx || liveDetection.confidence > 0.3;

  // SVG circular hold progress ring geometry
  const ringRadius = 46;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const dashOffset = ringCircumference * (1 - (isPlayingVfx ? 1 : liveDetection.holdProgress));

  let statusHeadline = 'Sẵn sàng kết ấn';
  let statusDetail = `Đưa tay vào khung hình và tạo ấn ${targetSign.displayName}`;
  let statusTone: 'neutral' | 'matched' | 'warn' = 'neutral';

  if (isPlayingVfx) {
    statusTone = 'matched';
    statusHeadline = `Hoàn tất chuỗi ấn · Đang thi triển ${vfxJutsu.name}`;
    statusDetail = 'Nhẫn thuật đã kích hoạt thành công!';
  } else if (liveDetection.isTargetMatched) {
    statusTone = 'matched';
    statusHeadline = `Đúng ấn ${targetSign.displayName} · Giữ yên tay`;
    statusDetail = `Độ chính xác ${confidencePercent}% (trên 30%) · Còn ${liveDetection.remainingSeconds.toFixed(1)}s`;
  } else if (liveDetection.rejectionReason === 'low_confidence' && detectedSignMeta) {
    statusTone = 'warn';
    statusHeadline = `Độ chính xác ${confidencePercent}% — chưa đạt trên 30%`;
    statusDetail = `Đang nghiêng về ấn ${detectedSignMeta.displayName}, hãy chỉnh tay rõ ánh sáng hơn.`;
  } else if (liveDetection.rejectionReason === 'wrong_sign' && detectedSignMeta) {
    statusTone = 'warn';
    statusHeadline = `Đang nhận: ${detectedSignMeta.displayName} (${confidencePercent}%)`;
    statusDetail = `Cần kết ấn: ${targetSign.displayName} (${targetSign.kanji})`;
  } else if (cameraActive || simulationMode) {
    statusTone = 'neutral';
    statusHeadline = simulationMode
      ? 'Chọn ấn ở bảng mô phỏng bên dưới để giữ 3 giây'
      : 'Đưa hai bàn tay vào chính giữa khung camera';
    statusDetail = `Mục tiêu: ${targetSign.displayName} · Ngưỡng công nhận > 30%`;
  }

  return (
    <section className="flex flex-col gap-4" aria-label="Sân luyện nhận diện ấn thủ">
      {/* Main Interactive Camera / Dojo Frame */}
      <div
        className="relative aspect-[16/11] w-full overflow-hidden rounded-xl border border-[#E8C68A]/20 bg-[#12100D]"
        data-testid="camera-dojo-stage"
      >
        {/* Atmospheric twilight dojo backdrop shown whenever webcam is off */}
        {!cameraActive &&
          (DOJO_BACKDROP_URL ? (
            <img
              src={DOJO_BACKDROP_URL}
              alt="Võ đường luyện nhẫn thuật Konoha"
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover opacity-55"
            />
          ) : (
            <div
              aria-hidden="true"
              className="absolute inset-0 overflow-hidden bg-[radial-gradient(ellipse_at_50%_22%,rgba(232,93,34,0.28),rgba(24,18,13,0.96)_62%,#0E0C0A_100%)]"
            >
              <svg
                viewBox="0 0 800 550"
                preserveAspectRatio="xMidYMid slice"
                className="h-full w-full opacity-35"
              >
                <defs>
                  <pattern id="shoji-grid" width="80" height="80" patternUnits="userSpaceOnUse">
                    <path
                      d="M 80 0 L 0 0 0 80"
                      fill="none"
                      stroke="#E8C68A"
                      strokeWidth="1"
                      strokeOpacity="0.28"
                    />
                  </pattern>
                </defs>
                <rect width="800" height="550" fill="url(#shoji-grid)" />
                <circle
                  cx="400"
                  cy="210"
                  r="140"
                  fill="none"
                  stroke="#E85D22"
                  strokeWidth="2"
                  strokeOpacity="0.45"
                  strokeDasharray="10 8"
                />
                <circle
                  cx="400"
                  cy="210"
                  r="105"
                  fill="none"
                  stroke="#D9A441"
                  strokeWidth="1.5"
                  strokeOpacity="0.4"
                />
              </svg>
            </div>
          ))}

        {/* Live mirrored webcam video */}
        <video
          ref={videoRef}
          playsInline
          muted
          className={`absolute inset-0 h-full w-full -scale-x-100 object-cover ${
            cameraActive ? 'opacity-100' : 'pointer-events-none opacity-0'
          }`}
        />

        {/* MediaPipe Chakra Hand Landmarks Canvas Overlay */}
        <canvas
          ref={overlayCanvasRef}
          width={640}
          height={440}
          className={`pointer-events-none absolute inset-0 h-full w-full ${
            cameraActive ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {/* Measured top & bottom scrims for WCAG AA text legibility */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0E0C0A]/75 via-transparent to-[#0E0C0A]/90"
        />

        {/* Subtle shinobi framing corners */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-4 border border-[#E8C68A]/12 rounded-lg"
        />

        {/* Top HUD Strip: Active Jutsu Title + Element */}
        <div className="absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-4 px-5 py-4">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#D9A441]">
              {customPracticeSign
                ? 'Chế độ luyện từng ấn'
                : `${elemMeta.label} · ${activeJutsu.rank} · ${activeJutsu.kanjiTitle}`}
            </p>
            <h1 className="mt-0.5 truncate font-display text-lg font-bold text-[#FFF7EA] sm:text-xl">
              {customPracticeSign
                ? `Luyện Ấn ${ZODIAC_BY_ID[customPracticeSign].displayName}`
                : activeJutsu.name}
            </h1>
          </div>

          {/* 3.0s Chakra Hold Circular Ring */}
          <div
            className="relative flex h-[76px] w-[76px] shrink-0 items-center justify-center rounded-full bg-[#0E0C0A]/80 backdrop-blur-sm"
            data-testid="hold-timer-ring"
            aria-label={`Tiến độ giữ ấn ${Math.round(liveDetection.holdProgress * 100)}%`}
          >
            <svg className="h-[76px] w-[76px] -rotate-90" viewBox="0 0 104 104">
              <circle
                cx="52"
                cy="52"
                r={ringRadius}
                fill="none"
                stroke="rgba(232, 198, 138, 0.18)"
                strokeWidth="6"
              />
              <circle
                cx="52"
                cy="52"
                r={ringRadius}
                fill="none"
                stroke={liveDetection.isTargetMatched ? '#E85D22' : '#38BDF8'}
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={dashOffset}
                className="transition-[stroke-dashoffset] duration-75"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-mono text-sm font-semibold text-[#FFF7EA] tabular-nums">
                {liveDetection.isTargetMatched || liveDetection.holdProgress > 0
                  ? `${liveDetection.remainingSeconds.toFixed(1)}s`
                  : '3.0s'}
              </span>
              <span className="text-[10px] text-[#B5A591]">giữ ấn</span>
            </div>
          </div>
        </div>

        {/* Center Call-to-Action when neither camera nor simulation is running */}
        {!cameraActive && !simulationMode && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center px-6 text-center">
            <div className="w-full max-w-lg rounded-xl border border-[#E8C68A]/22 bg-[#120F0C]/88 px-6 py-5 backdrop-blur-md">
              <p className="font-kanji text-3xl font-black text-[#E85D22]">忍術</p>
              <h2 className="mt-2 font-display text-xl font-bold text-[#FFF7EA]">
                Bắt Đầu Luyện Kết Ấn AI
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[#CFC0AB]">
                Bật camera để mô hình AI nhận diện bàn tay trực tiếp theo 12 con giáp, hoặc dùng chế độ mô phỏng ngay không cần camera.
              </p>

              {cameraError && (
                <div
                  role="alert"
                  className="mt-3 flex items-start gap-2 rounded-lg border border-red-500/35 bg-red-950/50 px-3 py-2 text-left text-xs text-red-200"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                  <span>{cameraError}</span>
                </div>
              )}

              {cameraLoading && (
                <p className="mt-3 text-xs font-medium text-[#E8C68A]" role="status">
                  {loadingStatus || 'Đang tải mô hình MediaPipe và TensorFlow.js...'}
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5 sm:flex-nowrap">
                <button
                  type="button"
                  onClick={onStartCamera}
                  disabled={cameraLoading}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#E85D22] px-4 py-2.5 text-sm font-semibold text-[#0E0C0A] transition-colors hover:bg-[#F36D33] disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  <Camera className="h-4 w-4" aria-hidden="true" />
                  <span>{cameraLoading ? 'Đang nạp mô hình...' : 'Bật Camera AI'}</span>
                </button>
                <button
                  type="button"
                  onClick={onToggleSimulationMode}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#E8C68A]/25 bg-[#201B16] px-4 py-2.5 text-sm font-semibold text-[#F4ECE1] transition-colors hover:bg-[#2B241E] whitespace-nowrap shrink-0"
                >
                  <Hand className="h-4 w-4" aria-hidden="true" />
                  <span>Thử Chế Độ Mô Phỏng</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Crimson Red Kanji Zoom & Fade Overlay when a hand sign is completed */}
        {recentLockBurst && (
          <div
            key={recentLockBurst.id}
            data-testid="seal-kanji-burst"
            aria-live="polite"
            className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center overflow-hidden"
          >
            <div
              aria-hidden="true"
              className="animate-red-seal-ring absolute h-40 w-40 rounded-full border-4 border-[#DC2626]/80 shadow-[0_0_40px_rgba(220,38,38,0.75)] sm:h-48 sm:w-48"
            />
            <div className="animate-red-kanji-burst flex flex-col items-center select-none">
              <span className="font-kanji red-kanji-glow text-8xl font-black leading-none text-[#EF233C] sm:text-9xl">
                {recentLockBurst.kanji}
              </span>
              <span className="red-kanji-subglow mt-2 font-display text-sm font-bold tracking-widest uppercase text-[#FF4D5E]">
                {recentLockBurst.zodiacShort} · {recentLockBurst.japaneseLabel}
              </span>
            </div>
          </div>
        )}

        {/* Bottom HUD: Live Recognition Readout + >30% Accuracy Bar */}
        <div className="absolute inset-x-0 bottom-0 z-10 px-5 pb-4 pt-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                {statusTone === 'matched' ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#52DFA7]" aria-hidden="true" />
                ) : statusTone === 'warn' ? (
                  <AlertCircle className="h-4 w-4 shrink-0 text-[#F5B041]" aria-hidden="true" />
                ) : (
                  <Hand className="h-4 w-4 shrink-0 text-[#B5A591]" aria-hidden="true" />
                )}
                <p
                  data-testid="recognition-status-text"
                  className={`truncate text-sm font-semibold ${
                    statusTone === 'matched'
                      ? 'text-[#7CECC0]'
                      : statusTone === 'warn'
                        ? 'text-[#F7C56B]'
                        : 'text-[#F4ECE1]'
                  }`}
                >
                  {statusHeadline}
                </p>
              </div>
              <p className="mt-0.5 text-xs text-[#C7B7A2]">{statusDetail}</p>
            </div>

            {/* Live Accuracy Bar with explicit 30% recognition line */}
            <div className="w-full max-w-[240px]">
              <div className="mb-1 flex items-center justify-between text-[11px] tabular-nums">
                <span className="text-[#C7B7A2]">Độ chính xác AI</span>
                <span
                  data-testid="confidence-readout"
                  className={`font-mono font-semibold ${
                    passesThreshold ? 'text-[#7CECC0]' : 'text-[#F7C56B]'
                  }`}
                >
                  {confidencePercent}% {passesThreshold ? '(Đạt >30%)' : '(Cần >30%)'}
                </span>
              </div>
              <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-[#2A241E]">
                {/* Accuracy fill bar */}
                <div
                  className={`h-full transition-all duration-100 ${
                    isPlayingVfx || liveDetection.isTargetMatched
                      ? 'bg-[#10B981]'
                      : passesThreshold
                        ? 'bg-[#E85D22]'
                        : 'bg-[#94836E]'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(0, confidencePercent))}%` }}
                />
                {/* Vertical 30% threshold indicator line */}
                <div
                  aria-hidden="true"
                  title="Ngưỡng công nhận 30%"
                  className="absolute inset-y-0 left-[30%] w-[2px] bg-[#FFF7EA]"
                />
              </div>
              <div className="mt-0.5 flex justify-between text-[10px] text-[#9A8A76] tabular-nums">
                <span>0%</span>
                <span className="text-[#E8C68A]">Ngưỡng 30%</span>
                <span>100%</span>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Stage Elemental Jutsu Canvas VFX Layer */}
        <JutsuEffectsCanvas
          activeJutsu={vfxJutsu}
          triggerId={vfxTriggerId}
          onEffectEnd={onEffectEnd}
        />
      </div>

      {/* Practice Simulator Panel (allows full testing without webcam & inspecting >30% rule) */}
      <div className="rounded-xl border border-[#E8C68A]/15 bg-[#171411] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-[#D9A441]" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-semibold text-[#F4ECE1]">
                Chế Độ Mô Phỏng Ấn Thủ (Không Cần Camera)
              </h3>
              <p className="text-xs text-[#A89882]">
                Dùng khi thiết bị không có webcam hoặc muốn thử quy tắc độ chính xác &gt;30% và giữ 3 giây.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleSimulationMode}
            aria-pressed={simulationMode}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
              simulationMode
                ? 'bg-[#E85D22] text-[#0E0C0A] hover:bg-[#F36D33]'
                : 'border border-[#E8C68A]/22 bg-[#221D18] text-[#F4ECE1] hover:bg-[#2C251F]'
            }`}
          >
            {simulationMode ? 'Đang bật mô phỏng' : 'Bật mô phỏng'}
          </button>
        </div>

        {simulationMode && (
          <div className="mt-4 space-y-4 border-t border-[#E8C68A]/12 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <label
                htmlFor="sim-confidence-slider"
                className="flex flex-1 min-w-[220px] flex-col gap-1.5 text-xs text-[#D6C5AE]"
              >
                <span className="flex items-center justify-between tabular-nums">
                  <span>Độ chính xác mô phỏng</span>
                  <strong className="font-mono text-[#F7EFE2]">
                    {Math.round(simulatedConfidence * 100)}%{' '}
                    {simulatedConfidence > 0.3 ? '· Hợp lệ (>30%)' : '· Bị từ chối (≤30%)'}
                  </strong>
                </span>
                <input
                  id="sim-confidence-slider"
                  type="range"
                  min={10}
                  max={98}
                  step={1}
                  value={Math.round(simulatedConfidence * 100)}
                  onChange={(e) => onChangeSimulatedConfidence(Number(e.target.value) / 100)}
                  className="accent-[#E85D22] cursor-pointer"
                />
              </label>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSelectSimulatedSign(targetSignId)}
                  className="rounded-lg bg-[#E85D22] px-3.5 py-2 text-xs font-semibold text-[#0E0C0A] transition-colors hover:bg-[#F36D33] whitespace-nowrap"
                >
                  Giữ đúng ấn {targetSign.zodiacShort}
                </button>
                <button
                  type="button"
                  onClick={() => onSelectSimulatedSign(null)}
                  className="rounded-lg border border-[#E8C68A]/20 bg-[#221D18] px-3 py-2 text-xs font-semibold text-[#DDD0BE] transition-colors hover:bg-[#2C251F] whitespace-nowrap"
                >
                  Thả tay
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
              {ZODIAC_SIGNS.map((sign) => {
                const isSelected = simulatedSign === sign.id;
                const isTarget = targetSignId === sign.id;
                return (
                  <button
                    key={sign.id}
                    type="button"
                    onClick={() => onSelectSimulatedSign(isSelected ? null : sign.id)}
                    className={`rounded-md border px-2 py-2 text-center text-xs font-medium transition-colors whitespace-nowrap ${
                      isSelected
                        ? 'border-[#E85D22] bg-[#E85D22]/20 text-[#FFF7EA] font-semibold'
                        : isTarget
                          ? 'border-[#D9A441]/50 bg-[#262018] text-[#F4D391]'
                          : 'border-[#E8C68A]/12 bg-[#1D1915] text-[#C8B9A4] hover:border-[#E8C68A]/30'
                    }`}
                  >
                    <span className="font-kanji mr-1 text-[#E85D22]">{sign.kanji}</span>
                    {sign.zodiacShort}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
