import { useCallback, useEffect, useRef, useState } from 'react';
import { JUTSUS, type Jutsu } from './data/jutsus';
import { ZODIAC_BY_ID, type ModelSignId } from './data/zodiacSigns';
import {
  HAND_CONNECTIONS,
  NarutoHandSignPipeline,
  type LandmarkPoint,
  type NormalizedRect,
} from './engine/mlPipeline';
import {
  createInitialTrainingState,
  DEFAULT_RECOGNITION_CONFIG,
  evaluatePredictionStep,
  type PredictionFrame,
  type SequenceTrainingState,
} from './engine/recognitionState';
import { soundEngine } from './engine/soundEffects';
import {
  CameraDojoStage,
  type LiveDetectionSnapshot,
  type SealLockBurst,
} from './components/CameraDojoStage';
import { JutsuSequenceBar } from './components/JutsuSequenceBar';
import { JutsuShowcase } from './components/JutsuShowcase';
import { TargetSignGuideCard } from './components/TargetSignGuideCard';
import { TopBar, type AppView } from './components/TopBar';
import { ZodiacEncyclopedia } from './components/ZodiacEncyclopedia';

const EMPTY_DETECTION: LiveDetectionSnapshot = {
  hasHand: false,
  detectedSign: null,
  confidence: 0,
  topPredictions: [],
  isTargetMatched: false,
  holdProgress: 0,
  remainingSeconds: 3.0,
  rejectionReason: null,
};

function drawChakraOverlay(
  canvas: HTMLCanvasElement,
  landmarksList: LandmarkPoint[][],
  boundingBox: NormalizedRect | null,
  isMatched: boolean,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  if (landmarksList.length === 0) return;

  const strokeColor = isMatched ? '#52DFA7' : '#E85D22';
  const pointColor = isMatched ? '#A7F3D0' : '#F7C56B';

  // Draw sleek corner brackets around detected hand bounding box
  if (boundingBox) {
    const x = Math.max(4, boundingBox.minX * w);
    const y = Math.max(4, boundingBox.minY * h);
    const bw = Math.min(w - x - 4, (boundingBox.maxX - boundingBox.minX) * w);
    const bh = Math.min(h - y - 4, (boundingBox.maxY - boundingBox.minY) * h);
    const corner = Math.min(20, bw * 0.2, bh * 0.2);

    ctx.save();
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    // Top-left
    ctx.moveTo(x, y + corner);
    ctx.lineTo(x, y);
    ctx.lineTo(x + corner, y);
    // Top-right
    ctx.moveTo(x + bw - corner, y);
    ctx.lineTo(x + bw, y);
    ctx.lineTo(x + bw, y + corner);
    // Bottom-right
    ctx.moveTo(x + bw, y + bh - corner);
    ctx.lineTo(x + bw, y + bh);
    ctx.lineTo(x + bw - corner, y + bh);
    // Bottom-left
    ctx.moveTo(x + corner, y + bh);
    ctx.lineTo(x, y + bh);
    ctx.lineTo(x, y + bh - corner);
    ctx.stroke();
    ctx.restore();
  }

  // Draw subtle glowing hand skeleton lines
  ctx.save();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 2;
  ctx.globalAlpha = 0.85;
  for (const landmarks of landmarksList) {
    ctx.beginPath();
    for (const [sIdx, eIdx] of HAND_CONNECTIONS) {
      const s = landmarks[sIdx];
      const e = landmarks[eIdx];
      ctx.moveTo(s.x * w, s.y * h);
      ctx.lineTo(e.x * w, e.y * h);
    }
    ctx.stroke();

    ctx.fillStyle = pointColor;
    for (const pt of landmarks) {
      ctx.beginPath();
      ctx.arc(pt.x * w, pt.y * h, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('dojo');
  const [activeJutsu, setActiveJutsu] = useState<Jutsu>(JUTSUS[0]);
  const [customPracticeSign, setCustomPracticeSign] = useState<ModelSignId | null>(null);
  const [masteredIds, setMasteredIds] = useState<Set<string>>(() => new Set());
  const [muted, setMuted] = useState(false);

  // Camera & ML pipeline state
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState('');
  const [cameraError, setCameraError] = useState<string | null>(null);

  // Simulation mode state (for camera-less training & verification)
  const [simulationMode, setSimulationMode] = useState(false);
  const [simulatedSign, setSimulatedSign] = useState<ModelSignId | null>(null);
  const [simulatedConfidence, setSimulatedConfidence] = useState(0.82);

  // Sequence progress & live UI feedback
  const activeSequence: ModelSignId[] = customPracticeSign
    ? [customPracticeSign]
    : activeJutsu.sequence;

  const [trainingState, setTrainingState] = useState<SequenceTrainingState>(() =>
    createInitialTrainingState(JUTSUS[0].sequence),
  );
  const trainingStateRef = useRef<SequenceTrainingState>(trainingState);
  trainingStateRef.current = trainingState;

  const [liveDetection, setLiveDetection] = useState<LiveDetectionSnapshot>(EMPTY_DETECTION);
  const [recentLockBurst, setRecentLockBurst] = useState<SealLockBurst | null>(null);
  const [vfxJutsu, setVfxJutsu] = useState<Jutsu | null>(null);
  const [vfxTriggerId, setVfxTriggerId] = useState(0);

  // Refs for webcam, canvases, ML model, and loop stability
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const captureCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const pipelineRef = useRef<NarutoHandSignPipeline | null>(null);
  const lockTimerRef = useRef<number | null>(null);
  const lockBurstIdRef = useRef(0);

  const activeJutsuRef = useRef(activeJutsu);
  activeJutsuRef.current = activeJutsu;
  const customPracticeRef = useRef(customPracticeSign);
  customPracticeRef.current = customPracticeSign;
  const simulatedSignRef = useRef(simulatedSign);
  simulatedSignRef.current = simulatedSign;
  const simulatedConfidenceRef = useRef(simulatedConfidence);
  simulatedConfidenceRef.current = simulatedConfidence;

  const triggerJutsuEffect = useCallback((jutsu: Jutsu) => {
    setVfxJutsu(jutsu);
    setVfxTriggerId((id) => id + 1);
    soundEngine.playJutsuUnleash(jutsu.element);
  }, []);

  const showLockFlash = useCallback((signId: ModelSignId) => {
    const zodiac = ZODIAC_BY_ID[signId];
    lockBurstIdRef.current += 1;
    setRecentLockBurst({
      id: lockBurstIdRef.current,
      kanji: zodiac.kanji,
      zodiacShort: zodiac.zodiacShort,
      japaneseLabel: zodiac.japaneseLabel,
    });
    if (lockTimerRef.current) {
      window.clearTimeout(lockTimerRef.current);
    }
    lockTimerRef.current = window.setTimeout(() => {
      setRecentLockBurst(null);
    }, 1200);
  }, []);

  const resetForSequence = useCallback((seq: ModelSignId[]) => {
    const fresh = createInitialTrainingState(seq);
    trainingStateRef.current = fresh;
    setTrainingState(fresh);
    setLiveDetection(EMPTY_DETECTION);
    setSimulatedSign(null);
  }, []);

  const processFrame = useCallback(
    (
      frame: PredictionFrame,
      topPredictions: Array<{ signId: ModelSignId; probability: number }>,
      nowMs: number,
    ) => {
      const current = trainingStateRef.current;
      // Automatically restart sequence cleanly after a completed jutsu if user keeps practicing
      const baseState = current.completed
        ? createInitialTrainingState(current.sequence)
        : current;

      const evalRes = evaluatePredictionStep(
        baseState,
        frame,
        nowMs,
        DEFAULT_RECOGNITION_CONFIG,
      );

      trainingStateRef.current = evalRes.nextState;
      setTrainingState(evalRes.nextState);
      setLiveDetection({
        hasHand: frame.hasHand,
        detectedSign: frame.predictedSign,
        confidence: frame.confidence,
        topPredictions,
        isTargetMatched: evalRes.isTargetMatched,
        holdProgress: evalRes.holdProgress,
        remainingSeconds: evalRes.remainingSeconds,
        rejectionReason: evalRes.rejectionReason,
      });

      if (evalRes.stepAdvanced && evalRes.lockedSign) {
        soundEngine.playSealLock(evalRes.nextState.currentStepIndex);
        showLockFlash(evalRes.lockedSign);

        // In simulation mode, release held sign after locking so user deliberately triggers next step
        if (!streamRef.current) {
          setSimulatedSign(null);
        }

        if (evalRes.jutsuCompleted) {
          if (customPracticeRef.current) {
            // Single-sign practice completed: reset smoothly after brief flash
            window.setTimeout(() => {
              const fresh = createInitialTrainingState([customPracticeRef.current!]);
              trainingStateRef.current = fresh;
              setTrainingState(fresh);
            }, 900);
          } else {
            const finishedJutsu = activeJutsuRef.current;
            setMasteredIds((prev) => {
              const next = new Set(prev);
              next.add(finishedJutsu.id);
              return next;
            });
            triggerJutsuEffect(finishedJutsu);
          }
        }
      }

      return evalRes;
    },
    [showLockFlash, triggerJutsuEffect],
  );

  // Stop webcam helper
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (overlayCanvasRef.current) {
      const ctx = overlayCanvasRef.current.getContext('2d');
      ctx?.clearRect(0, 0, overlayCanvasRef.current.width, overlayCanvasRef.current.height);
    }
    setCameraActive(false);
    setLiveDetection(EMPTY_DETECTION);
  }, []);

  // Start webcam & load real GitHub MediaPipe + Teachable Machine models
  const startCamera = useCallback(async () => {
    setCameraError(null);
    setCameraLoading(true);
    setSimulationMode(false);
    setSimulatedSign(null);
    setActiveView('dojo');

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Trình duyệt không hỗ trợ truy cập camera. Hãy dùng Chế Độ Mô Phỏng.');
      }

      setLoadingStatus('Đang yêu cầu quyền truy cập camera...');
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: 'user',
        },
        audio: false,
      });

      streamRef.current = stream;

      if (!pipelineRef.current) {
        pipelineRef.current = new NarutoHandSignPipeline();
      }
      await pipelineRef.current.load((msg) => setLoadingStatus(msg));

      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        await video.play();
      }

      setCameraActive(true);
    } catch (err) {
      stopCamera();
      const message =
        err instanceof Error
          ? err.message
          : 'Không thể khởi động camera hoặc tải mô hình nhận diện.';
      setCameraError(
        message.includes('Permission') || message.includes('NotAllowed')
          ? 'Bạn đã từ chối quyền camera. Hãy cấp quyền hoặc bấm "Thử Chế Độ Mô Phỏng".'
          : message,
      );
    } finally {
      setCameraLoading(false);
      setLoadingStatus('');
    }
  }, [stopCamera]);

  const handleToggleCamera = useCallback(() => {
    if (cameraActive) {
      stopCamera();
    } else {
      void startCamera();
    }
  }, [cameraActive, startCamera, stopCamera]);

  // Real-time Webcam + ML Inference Loop
  useEffect(() => {
    if (!cameraActive) return;

    if (!captureCanvasRef.current) {
      const c = document.createElement('canvas');
      c.width = 400;
      c.height = 400;
      captureCanvasRef.current = c;
    }

    let cancelled = false;
    let rafId = 0;
    let lastInferenceMs = 0;

    const runLoop = async () => {
      if (cancelled) return;
      const now = performance.now();
      const video = videoRef.current;
      const pipeline = pipelineRef.current;
      const captureCanvas = captureCanvasRef.current;

      // Run inference at ~15fps to keep CPU smooth and timer responsive
      if (
        video &&
        video.readyState >= 2 &&
        pipeline?.ready &&
        captureCanvas &&
        now - lastInferenceMs >= 65
      ) {
        lastInferenceMs = now;
        const capCtx = captureCanvas.getContext('2d');
        if (capCtx) {
          // Center-crop square & mirror horizontally (matching tmImage.Webcam(400, 400, flip=true))
          const vw = video.videoWidth || 640;
          const vh = video.videoHeight || 480;
          const side = Math.min(vw, vh);
          const sx = (vw - side) / 2;
          const sy = (vh - side) / 2;

          capCtx.save();
          capCtx.translate(400, 0);
          capCtx.scale(-1, 1);
          capCtx.drawImage(video, sx, sy, side, side, 0, 0, 400, 400);
          capCtx.restore();

          try {
            const inference = await pipeline.predictFromCanvas(captureCanvas, now);
            if (cancelled) return;

            const evalRes = processFrame(
              {
                hasHand: inference.hasHand,
                predictedSign: inference.topSign,
                confidence: inference.topConfidence,
              },
              inference.probabilities.slice(0, 3),
              now,
            );

            if (overlayCanvasRef.current) {
              drawChakraOverlay(
                overlayCanvasRef.current,
                inference.landmarks,
                inference.boundingBox,
                evalRes.isTargetMatched,
              );
            }
          } catch {
            // Skip occasional transient inference frame error
          }
        }
      }

      if (!cancelled) {
        rafId = window.requestAnimationFrame(runLoop);
      }
    };

    rafId = window.requestAnimationFrame(runLoop);
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
    };
  }, [cameraActive, processFrame]);

  // Simulation Mode Real-Time Loop (runs the exact same recognition state machine)
  useEffect(() => {
    if (!simulationMode || cameraActive) return;

    const intervalId = window.setInterval(() => {
      const now = performance.now();
      const simSign = simulatedSignRef.current;
      const simConf = simulatedConfidenceRef.current;

      processFrame(
        {
          hasHand: simSign !== null,
          predictedSign: simSign,
          confidence: simSign ? simConf : 0,
        },
        simSign ? [{ signId: simSign, probability: simConf }] : [],
        now,
      );
    }, 80);

    return () => window.clearInterval(intervalId);
  }, [simulationMode, cameraActive, processFrame]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      stopCamera();
      pipelineRef.current?.dispose();
      if (lockTimerRef.current) {
        window.clearTimeout(lockTimerRef.current);
      }
    };
  }, [stopCamera]);

  const handleChangeView = useCallback((view: AppView) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const handleSelectJutsu = (jutsu: Jutsu) => {
    setCustomPracticeSign(null);
    setActiveJutsu(jutsu);
    setVfxTriggerId(0);
    resetForSequence(jutsu.sequence);
    handleChangeView('dojo');
  };

  const handlePracticeSingleSign = (signId: ModelSignId) => {
    setCustomPracticeSign(signId);
    setVfxTriggerId(0);
    resetForSequence([signId]);
    handleChangeView('dojo');
  };

  const handleJumpToStep = (stepIndex: number) => {
    const seq = activeSequence;
    const clamped = Math.max(0, Math.min(seq.length - 1, stepIndex));
    const nextState: SequenceTrainingState = {
      sequence: seq,
      currentStepIndex: clamped,
      holdElapsedMs: 0,
      lastValidTickMs: null,
      lastTickMs: null,
      completed: false,
    };
    trainingStateRef.current = nextState;
    setTrainingState(nextState);
    setLiveDetection(EMPTY_DETECTION);
  };

  const handleSkipStep = () => {
    const curr = trainingStateRef.current;
    if (curr.completed) {
      resetForSequence(activeSequence);
      return;
    }
    const isLast = curr.currentStepIndex >= curr.sequence.length - 1;
    if (isLast) {
      const completedState: SequenceTrainingState = {
        ...curr,
        currentStepIndex: curr.sequence.length,
        holdElapsedMs: 0,
        completed: true,
      };
      trainingStateRef.current = completedState;
      setTrainingState(completedState);
      if (!customPracticeSign) {
        setMasteredIds((prev) => new Set(prev).add(activeJutsu.id));
        triggerJutsuEffect(activeJutsu);
      }
    } else {
      handleJumpToStep(curr.currentStepIndex + 1);
    }
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.muted = next;
  };

  const safeStepIndex = Math.min(trainingState.currentStepIndex, activeSequence.length - 1);
  const currentTargetSignId = activeSequence[safeStepIndex];

  return (
    <div className="shinobi-scroll-bg min-h-screen flex flex-col text-[#F4ECE1]">
      <TopBar
        activeView={activeView}
        onChangeView={handleChangeView}
        cameraActive={cameraActive}
        cameraLoading={cameraLoading}
        onToggleCamera={handleToggleCamera}
      />

      <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-6 sm:px-6 lg:py-7">
        {activeView === 'dojo' && (
          <div className="space-y-5">
            {/* Sequence Progress Scroll */}
            <JutsuSequenceBar
              sequence={activeSequence}
              currentStepIndex={trainingState.currentStepIndex}
              holdProgress={liveDetection.holdProgress}
              completed={trainingState.completed}
              onJumpToStep={handleJumpToStep}
            />

            {/* Two-Zone Educational Sandbox Split: Stage (Left ~62%) + Guide & Jutsu Deck (Right ~38%) */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
              <div className="lg:col-span-7 xl:col-span-8">
                <CameraDojoStage
                  activeJutsu={activeJutsu}
                  customPracticeSign={customPracticeSign}
                  targetSignId={currentTargetSignId}
                  cameraActive={cameraActive}
                  cameraLoading={cameraLoading}
                  loadingStatus={loadingStatus}
                  cameraError={cameraError}
                  simulationMode={simulationMode}
                  simulatedSign={simulatedSign}
                  simulatedConfidence={simulatedConfidence}
                  liveDetection={liveDetection}
                  recentLockBurst={recentLockBurst}
                  vfxJutsu={vfxJutsu}
                  vfxTriggerId={vfxTriggerId}
                  videoRef={videoRef}
                  overlayCanvasRef={overlayCanvasRef}
                  onStartCamera={() => void startCamera()}
                  onToggleSimulationMode={() => {
                    if (cameraActive) stopCamera();
                    setSimulationMode((prev) => {
                      const next = !prev;
                      if (!next) {
                        setSimulatedSign(null);
                        setLiveDetection(EMPTY_DETECTION);
                      }
                      return next;
                    });
                  }}
                  onSelectSimulatedSign={setSimulatedSign}
                  onChangeSimulatedConfidence={setSimulatedConfidence}
                  onEffectEnd={() => setVfxTriggerId(0)}
                />
              </div>

              <div className="lg:col-span-5 xl:col-span-4">
                <TargetSignGuideCard
                  activeJutsu={activeJutsu}
                  customPracticeSign={customPracticeSign}
                  targetSignId={currentTargetSignId}
                  stepNumber={Math.min(
                    trainingState.currentStepIndex + (trainingState.completed ? 0 : 1),
                    activeSequence.length,
                  )}
                  totalSteps={activeSequence.length}
                  masteredIds={masteredIds}
                  muted={muted}
                  onToggleMute={handleToggleMute}
                  onResetSequence={() => {
                    setVfxTriggerId(0);
                    resetForSequence(activeSequence);
                  }}
                  onSkipStep={handleSkipStep}
                  onSelectJutsu={handleSelectJutsu}
                  onPreviewEffect={triggerJutsuEffect}
                  onExitCustomPractice={() => {
                    setCustomPracticeSign(null);
                    resetForSequence(activeJutsu.sequence);
                  }}
                />
              </div>
            </div>
          </div>
        )}

        {activeView === 'zodiac' && (
          <ZodiacEncyclopedia onPracticeSign={handlePracticeSingleSign} />
        )}

        {activeView === 'showcase' && (
          <JutsuShowcase
            masteredIds={masteredIds}
            onSelectForTraining={handleSelectJutsu}
            onPlaySound={(jutsu) => soundEngine.playJutsuUnleash(jutsu.element)}
          />
        )}
      </main>

      <footer className="mt-auto border-t border-[#E8C68A]/12 bg-[#0B0908] px-4 py-4 sm:px-6">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-3 text-xs text-[#8E7F6D]">
          <p>
            Học Viện Nhẫn Thuật · Mô hình nhận diện ấn thủ AI từ kho mã nguồn{' '}
            <a
              href="https://github.com/ben-tiki/naruto-handsign-recognition"
              target="_blank"
              rel="noreferrer"
              className="text-[#C7B39B] underline decoration-[#E8C68A]/35 underline-offset-2 hover:text-[#F4ECE1]"
            >
              ben-tiki/naruto-handsign-recognition
            </a>
          </p>
          <p>Quy tắc công nhận: Độ chính xác &gt; 30% · Giữ ấn 3.0 giây</p>
        </div>
      </footer>
    </div>
  );
}
