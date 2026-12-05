import * as tf from '@tensorflow/tfjs';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { MODEL_LABELS_ORDER, type ModelSignId } from '../data/zodiacSigns';

const REPO_CDN_BASE =
  'https://cdn.jsdelivr.net/gh/ben-tiki/naruto-handsign-recognition@main/assets';
const MEDIAPIPE_WASM_URL =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm';
const MEDIAPIPE_WASM_FALLBACK =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm';

const MODEL_JSON_URL = `${REPO_CDN_BASE}/models/teachable-machine/model.json`;
const MODEL_METADATA_URL = `${REPO_CDN_BASE}/models/teachable-machine/metadata.json`;
const HAND_LANDMARKER_URL = `${REPO_CDN_BASE}/models/mediapipe/hand_landmarker.task`;

/** Model is trained on 224x224 grayscale crops with red hand landmarks */
const MODEL_INPUT_SIZE = 224;
const BOUNDING_BOX_PADDING = 0.025;
const ONE_HAND_AMPLIFICATION_FACTOR = 2;

export const HAND_CONNECTIONS: ReadonlyArray<[number, number]> = [
  [0, 1], [1, 2], [2, 3], [3, 4], // Thumb
  [0, 5], [5, 6], [6, 7], [7, 8], // Index
  [0, 9], [9, 10], [10, 11], [11, 12], // Middle
  [0, 13], [13, 14], [14, 15], [15, 16], // Ring
  [0, 17], [17, 18], [18, 19], [19, 20], // Pinky
  [5, 9], [9, 13], [13, 17], [17, 0], // Palm
];

export interface NormalizedRect {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface LandmarkPoint {
  x: number;
  y: number;
  z?: number;
}

export interface SignProbability {
  signId: ModelSignId;
  probability: number;
}

export interface PipelineInferenceResult {
  hasHand: boolean;
  handCount: number;
  landmarks: LandmarkPoint[][];
  boundingBox: NormalizedRect | null;
  topSign: ModelSignId | null;
  topConfidence: number;
  probabilities: SignProbability[];
}

export class NarutoHandSignPipeline {
  private handLandmarker: HandLandmarker | null = null;
  private tmModel: tf.LayersModel | null = null;
  private labels: ModelSignId[] = [...MODEL_LABELS_ORDER];
  private cropCanvas: HTMLCanvasElement;
  private cropCtx: CanvasRenderingContext2D;
  private resizeCanvas: HTMLCanvasElement;
  private resizeCtx: CanvasRenderingContext2D;
  private isLoaded = false;

  constructor() {
    this.cropCanvas = document.createElement('canvas');
    this.cropCtx = this.cropCanvas.getContext('2d', { willReadFrequently: true })!;
    this.resizeCanvas = document.createElement('canvas');
    this.resizeCanvas.width = MODEL_INPUT_SIZE;
    this.resizeCanvas.height = MODEL_INPUT_SIZE;
    this.resizeCtx = this.resizeCanvas.getContext('2d', { willReadFrequently: true })!;
  }

  get ready(): boolean {
    return this.isLoaded && this.handLandmarker !== null && this.tmModel !== null;
  }

  async load(onProgress?: (status: string) => void): Promise<void> {
    if (this.ready) return;

    onProgress?.('Đang nạp bộ phát hiện bàn tay MediaPipe...');
    let vision;
    try {
      vision = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_FALLBACK);
    } catch {
      vision = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_URL);
    }

    this.handLandmarker = await runWithoutMediaPipeInfoLogs(() =>
      HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: HAND_LANDMARKER_URL,
        },
        runningMode: 'VIDEO',
        numHands: 2,
        minHandDetectionConfidence: 0.5,
        minHandPresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      }),
    );

    onProgress?.('Đang nạp mô hình AI nhận diện 12 ấn thủ Naruto...');
    try {
      const metaRes = await fetch(MODEL_METADATA_URL);
      if (metaRes.ok) {
        const meta = (await metaRes.json()) as { labels?: ModelSignId[] };
        if (Array.isArray(meta.labels) && meta.labels.length === 12) {
          this.labels = meta.labels;
        }
      }
    } catch {
      // Fall back to exact known labels order from metadata.json
    }

    await tf.ready();
    this.tmModel = await tf.loadLayersModel(MODEL_JSON_URL);

    // Warm up GPU/CPU shaders with a zero tensor
    tf.tidy(() => {
      const dummy = tf.zeros([1, MODEL_INPUT_SIZE, MODEL_INPUT_SIZE, 3]);
      const out = this.tmModel!.predict(dummy) as tf.Tensor;
      out.dataSync();
    });

    this.isLoaded = true;
    onProgress?.('Sẵn sàng kết ấn!');
  }

  /**
   * Runs the exact preprocessing & classification flow from ben-tiki/naruto-handsign-recognition:
   * 1. Detect hand landmarks on mirrored square webcam canvas
   * 2. Compute bounding box (merge overlapping 2 hands)
   * 3. Crop -> Grayscale -> Resize 224x224 -> Draw red landmarks
   * 4. Predict with Teachable Machine MobileNet model
   */
  async predictFromCanvas(
    sourceCanvas: HTMLCanvasElement,
    timestampMs: number,
  ): Promise<PipelineInferenceResult> {
    if (!this.ready || !this.handLandmarker || !this.tmModel) {
      return {
        hasHand: false,
        handCount: 0,
        landmarks: [],
        boundingBox: null,
        topSign: null,
        topConfidence: 0,
        probabilities: [],
      };
    }

    const mpResult = runSyncWithoutMediaPipeInfoLogs(() =>
      this.handLandmarker!.detectForVideo(sourceCanvas, timestampMs),
    );
    const detectedLandmarks = mpResult.landmarks ?? [];

    if (detectedLandmarks.length === 0) {
      return {
        hasHand: false,
        handCount: 0,
        landmarks: [],
        boundingBox: null,
        topSign: null,
        topConfidence: 0,
        probabilities: [],
      };
    }

    const rectangles = detectedLandmarks.map((hand) =>
      calculateHandBoundingBox(hand, detectedLandmarks.length),
    );

    let targetRect: NormalizedRect | null = null;
    if (detectedLandmarks.length === 1) {
      targetRect = rectangles[0];
    } else if (
      detectedLandmarks.length >= 2 &&
      doRectanglesOverlap(rectangles[0], rectangles[1])
    ) {
      targetRect = {
        minX: Math.min(rectangles[0].minX, rectangles[1].minX),
        maxX: Math.max(rectangles[0].maxX, rectangles[1].maxX),
        minY: Math.min(rectangles[0].minY, rectangles[1].minY),
        maxY: Math.max(rectangles[0].maxY, rectangles[1].maxY),
      };
    } else {
      // If 2 hands are visible but separated, still track the larger combined hand area
      // only when close; otherwise wait for hands to form a seal
      targetRect = null;
    }

    if (!targetRect) {
      return {
        hasHand: false,
        handCount: detectedLandmarks.length,
        landmarks: detectedLandmarks,
        boundingBox: null,
        topSign: null,
        topConfidence: 0,
        probabilities: [],
      };
    }

    this.preprocessForModel(sourceCanvas, targetRect, detectedLandmarks);

    const probsArray = tf.tidy(() => {
      const pixels = tf.browser.fromPixels(this.resizeCanvas);
      // Teachable Machine MobileNet normalization: [-1, 1]
      const normalized = pixels.toFloat().div(127.5).sub(1).expandDims(0);
      const output = this.tmModel!.predict(normalized) as tf.Tensor;
      return Array.from(output.dataSync());
    });

    const probabilities: SignProbability[] = this.labels
      .map((signId, idx) => ({
        signId,
        probability: probsArray[idx] ?? 0,
      }))
      .sort((a, b) => b.probability - a.probability);

    const best = probabilities[0] ?? null;

    return {
      hasHand: true,
      handCount: detectedLandmarks.length,
      landmarks: detectedLandmarks,
      boundingBox: targetRect,
      topSign: best ? best.signId : null,
      topConfidence: best ? best.probability : 0,
      probabilities,
    };
  }

  private preprocessForModel(
    sourceCanvas: HTMLCanvasElement,
    rect: NormalizedRect,
    landmarksList: LandmarkPoint[][],
  ): void {
    const camW = sourceCanvas.width;
    const camH = sourceCanvas.height;

    const cropW = Math.max(16, Math.round((rect.maxX - rect.minX) * camW));
    const cropH = Math.max(16, Math.round((rect.maxY - rect.minY) * camH));

    this.cropCanvas.width = cropW;
    this.cropCanvas.height = cropH;
    this.cropCtx.clearRect(0, 0, cropW, cropH);

    // 1. Crop bounding box from webcam canvas
    this.cropCtx.drawImage(
      sourceCanvas,
      rect.minX * camW,
      rect.minY * camH,
      (rect.maxX - rect.minX) * camW,
      (rect.maxY - rect.minY) * camH,
      0,
      0,
      cropW,
      cropH,
    );

    // 2. Convert to grayscale (exact average formula from ben-tiki/image-processing.js)
    const imageData = this.cropCtx.getImageData(0, 0, cropW, cropH);
    const data = imageData.data;
    for (let i = 0; i < data.length; i += 4) {
      const avg = (data[i] + data[i + 1] + data[i + 2]) / 3;
      data[i] = avg;
      data[i + 1] = avg;
      data[i + 2] = avg;
    }
    this.cropCtx.putImageData(imageData, 0, 0);

    // 3. Resize to 224x224
    this.resizeCtx.clearRect(0, 0, MODEL_INPUT_SIZE, MODEL_INPUT_SIZE);
    this.resizeCtx.drawImage(
      this.cropCanvas,
      0,
      0,
      MODEL_INPUT_SIZE,
      MODEL_INPUT_SIZE,
    );

    // 4. Draw red hand landmarks (trained with exact pointSize=2.5, lineWidth=1, color='red')
    for (const landmarks of landmarksList) {
      drawTrainingLandmarks(
        this.resizeCtx,
        landmarks,
        MODEL_INPUT_SIZE,
        MODEL_INPUT_SIZE,
        rect,
      );
    }
  }

  dispose(): void {
    this.handLandmarker?.close();
    this.handLandmarker = null;
    this.tmModel?.dispose();
    this.tmModel = null;
    this.isLoaded = false;
  }
}

function calculateHandBoundingBox(
  landmarks: LandmarkPoint[],
  handCount: number,
): NormalizedRect {
  let minX = landmarks[0].x;
  let maxX = minX;
  let minY = landmarks[0].y;
  let maxY = minY;

  for (const pt of landmarks) {
    if (pt.x < minX) minX = pt.x;
    if (pt.x > maxX) maxX = pt.x;
    if (pt.y < minY) minY = pt.y;
    if (pt.y > maxY) maxY = pt.y;
  }

  const padding =
    handCount === 1
      ? BOUNDING_BOX_PADDING * ONE_HAND_AMPLIFICATION_FACTOR
      : BOUNDING_BOX_PADDING;

  return {
    minX: minX - padding,
    maxX: maxX + padding,
    minY: minY - padding,
    maxY: maxY + padding,
  };
}

function doRectanglesOverlap(a: NormalizedRect, b: NormalizedRect): boolean {
  return a.minX < b.maxX && a.maxX > b.minX && a.minY < b.maxY && a.maxY > b.minY;
}

function drawTrainingLandmarks(
  ctx: CanvasRenderingContext2D,
  landmarks: LandmarkPoint[],
  width: number,
  height: number,
  rect: NormalizedRect,
): void {
  const spanX = Math.max(0.0001, rect.maxX - rect.minX);
  const spanY = Math.max(0.0001, rect.maxY - rect.minY);

  ctx.fillStyle = 'red';
  for (let i = 0; i < landmarks.length; i++) {
    const x = ((landmarks[i].x - rect.minX) / spanX) * width;
    const y = ((landmarks[i].y - rect.minY) / spanY) * height;
    ctx.beginPath();
    ctx.arc(x, y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.beginPath();
  ctx.strokeStyle = 'red';
  ctx.lineWidth = 1;
  for (const [startIdx, endIdx] of HAND_CONNECTIONS) {
    const s = landmarks[startIdx];
    const e = landmarks[endIdx];
    ctx.moveTo(((s.x - rect.minX) / spanX) * width, ((s.y - rect.minY) / spanY) * height);
    ctx.lineTo(((e.x - rect.minX) / spanX) * width, ((e.y - rect.minY) / spanY) * height);
  }
  ctx.stroke();
}

/**
 * MediaPipe's Emscripten WASM runtime routes C++ stderr INFO/WARNING lines
 * (such as XNNPACK delegate creation and FlatBuffer alignment warnings) through console.error.
 * Filter only those known harmless TFLite/MediaPipe chatter lines while preserving all real errors.
 */
function isHarmlessMediaPipeStderr(args: unknown[]): boolean {
  const first = args[0];
  if (typeof first !== 'string') return false;
  return (
    first.startsWith('INFO: Created TensorFlow Lite') ||
    first.startsWith('WARNING: Read-only tensor') ||
    first.includes('TensorFlow Lite XNNPACK delegate') ||
    first.includes('has an unaligned buffer') ||
    /^[IW]\d{4}\s/.test(first)
  );
}

async function runWithoutMediaPipeInfoLogs<T>(fn: () => Promise<T>): Promise<T> {
  const originalError = console.error;
  console.error = (...args: unknown[]) => {
    if (isHarmlessMediaPipeStderr(args)) return;
    originalError.apply(console, args);
  };
  try {
    return await fn();
  } finally {
    console.error = originalError;
  }
}

function runSyncWithoutMediaPipeInfoLogs<T>(fn: () => T): T {
  const originalError = console.error;
  console.error = (...args: unknown[]) => {
    if (isHarmlessMediaPipeStderr(args)) return;
    originalError.apply(console, args);
  };
  try {
    return fn();
  } finally {
    console.error = originalError;
  }
}
