import type { ModelSignId } from '../data/zodiacSigns';

/**
 * Core recognition rules requested by the user:
 * 1. Accuracy must be strictly greater than 30% (> 0.30) to recognize a hand sign as valid.
 * 2. Holding the valid target hand sign for 2.0 seconds (2000ms) advances to the next hand sign.
 */
export const DEFAULT_MIN_CONFIDENCE = 0.3;
export const DEFAULT_HOLD_DURATION_MS = 2000;
export const DEFAULT_JITTER_GRACE_MS = 350;

export type RejectionReason = 'no_hand' | 'wrong_sign' | 'low_confidence' | null;

export interface RecognitionConfig {
  minConfidence: number;
  holdDurationMs: number;
  jitterGraceMs: number;
}

export const DEFAULT_RECOGNITION_CONFIG: RecognitionConfig = {
  minConfidence: DEFAULT_MIN_CONFIDENCE,
  holdDurationMs: DEFAULT_HOLD_DURATION_MS,
  jitterGraceMs: DEFAULT_JITTER_GRACE_MS,
};

export interface PredictionFrame {
  /** Whether MediaPipe detected at least one valid hand bounding box (or simulation active) */
  hasHand: boolean;
  /** Top predicted model class (null when no hand) */
  predictedSign: ModelSignId | null;
  /** Probability of the top predicted class in [0, 1] */
  confidence: number;
}

export interface SequenceTrainingState {
  sequence: ModelSignId[];
  currentStepIndex: number;
  holdElapsedMs: number;
  lastValidTickMs: number | null;
  lastTickMs: number | null;
  completed: boolean;
}

export interface EvaluationResult {
  nextState: SequenceTrainingState;
  /** True when the predicted sign matches the active target AND confidence > minConfidence */
  isTargetMatched: boolean;
  /** Normalized progress in [0, 1] for the 2-second hold ring */
  holdProgress: number;
  /** Remaining hold seconds (e.g., 2.0 down to 0.0) */
  remainingSeconds: number;
  /** True on the exact tick a sign completes its 2-second hold */
  stepAdvanced: boolean;
  /** The sign that just locked in, if stepAdvanced is true */
  lockedSign: ModelSignId | null;
  /** True on the exact tick the final sign in the sequence finishes */
  jutsuCompleted: boolean;
  /** Helpful reason when not currently holding the right sign */
  rejectionReason: RejectionReason;
}

export function createInitialTrainingState(sequence: ModelSignId[]): SequenceTrainingState {
  return {
    sequence,
    currentStepIndex: 0,
    holdElapsedMs: 0,
    lastValidTickMs: null,
    lastTickMs: null,
    completed: false,
  };
}

/**
 * Pure check for whether a single frame satisfies the >30% accuracy rule for the target sign.
 */
export function isFrameAcceptedForTarget(
  frame: PredictionFrame,
  targetSign: ModelSignId,
  minConfidence: number = DEFAULT_MIN_CONFIDENCE,
): { accepted: boolean; reason: RejectionReason } {
  if (!frame.hasHand || frame.predictedSign === null) {
    return { accepted: false, reason: 'no_hand' };
  }
  if (frame.predictedSign !== targetSign) {
    return { accepted: false, reason: 'wrong_sign' };
  }
  // Strictly greater than 30% ("trên 30%")
  if (frame.confidence <= minConfidence) {
    return { accepted: false, reason: 'low_confidence' };
  }
  return { accepted: true, reason: null };
}

/**
 * Deterministic state machine step for real-time webcam or simulated frames.
 */
export function evaluatePredictionStep(
  state: SequenceTrainingState,
  frame: PredictionFrame,
  nowMs: number,
  config: RecognitionConfig = DEFAULT_RECOGNITION_CONFIG,
): EvaluationResult {
  if (state.completed || state.sequence.length === 0) {
    return {
      nextState: state,
      isTargetMatched: false,
      holdProgress: state.completed ? 1 : 0,
      remainingSeconds: 0,
      stepAdvanced: false,
      lockedSign: null,
      jutsuCompleted: false,
      rejectionReason: null,
    };
  }

  const targetSign = state.sequence[state.currentStepIndex];
  const dt =
    state.lastTickMs === null ? 0 : Math.max(0, Math.min(250, nowMs - state.lastTickMs));

  const { accepted, reason } = isFrameAcceptedForTarget(
    frame,
    targetSign,
    config.minConfidence,
  );

  if (accepted) {
    const nextHoldMs = Math.min(config.holdDurationMs, state.holdElapsedMs + dt);

    if (nextHoldMs >= config.holdDurationMs) {
      const isFinalStep = state.currentStepIndex >= state.sequence.length - 1;
      const nextState: SequenceTrainingState = {
        sequence: state.sequence,
        currentStepIndex: isFinalStep ? state.sequence.length : state.currentStepIndex + 1,
        holdElapsedMs: 0,
        lastValidTickMs: null,
        lastTickMs: nowMs,
        completed: isFinalStep,
      };
      return {
        nextState,
        isTargetMatched: true,
        holdProgress: 1,
        remainingSeconds: 0,
        stepAdvanced: true,
        lockedSign: targetSign,
        jutsuCompleted: isFinalStep,
        rejectionReason: null,
      };
    }

    const nextState: SequenceTrainingState = {
      ...state,
      holdElapsedMs: nextHoldMs,
      lastValidTickMs: nowMs,
      lastTickMs: nowMs,
    };

    const progress = nextHoldMs / config.holdDurationMs;
    return {
      nextState,
      isTargetMatched: true,
      holdProgress: progress,
      remainingSeconds: Math.max(0, (config.holdDurationMs - nextHoldMs) / 1000),
      stepAdvanced: false,
      lockedSign: null,
      jutsuCompleted: false,
      rejectionReason: null,
    };
  }

  // Brief jitter grace period so a single dropped webcam frame doesn't erase progress
  const withinGrace =
    state.lastValidTickMs !== null &&
    nowMs - state.lastValidTickMs <= config.jitterGraceMs &&
    state.holdElapsedMs > 0;

  const nextHoldMs = withinGrace ? state.holdElapsedMs : 0;
  const nextState: SequenceTrainingState = {
    ...state,
    holdElapsedMs: nextHoldMs,
    lastValidTickMs: withinGrace ? state.lastValidTickMs : null,
    lastTickMs: nowMs,
  };

  return {
    nextState,
    isTargetMatched: false,
    holdProgress: nextHoldMs / config.holdDurationMs,
    remainingSeconds: Math.max(0, (config.holdDurationMs - nextHoldMs) / 1000),
    stepAdvanced: false,
    lockedSign: null,
    jutsuCompleted: false,
    rejectionReason: reason,
  };
}
