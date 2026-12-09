import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialTrainingState,
  evaluatePredictionStep,
  isFrameAcceptedForTarget,
  DEFAULT_HOLD_DURATION_MS,
  DEFAULT_MIN_CONFIDENCE,
} from './recognitionState';
import { MODEL_LABELS_ORDER, ZODIAC_BY_ID, ZODIAC_SIGNS } from '../data/zodiacSigns';
import { JUTSUS } from '../data/jutsus';

test('accuracy rule rejects predictions at or below 30% and accepts strictly above 30%', () => {
  assert.equal(DEFAULT_MIN_CONFIDENCE, 0.3);
  assert.equal(DEFAULT_HOLD_DURATION_MS, 1000);

  const at25 = isFrameAcceptedForTarget(
    { hasHand: true, predictedSign: 'Tora', confidence: 0.25 },
    'Tora',
  );
  assert.equal(at25.accepted, false);
  assert.equal(at25.reason, 'low_confidence');

  const at30 = isFrameAcceptedForTarget(
    { hasHand: true, predictedSign: 'Tora', confidence: 0.3 },
    'Tora',
  );
  assert.equal(at30.accepted, false);
  assert.equal(at30.reason, 'low_confidence');

  const at31 = isFrameAcceptedForTarget(
    { hasHand: true, predictedSign: 'Tora', confidence: 0.31 },
    'Tora',
  );
  assert.equal(at31.accepted, true);
  assert.equal(at31.reason, null);
});

test('wrong sign or missing hand is rejected with accurate reason', () => {
  const noHand = isFrameAcceptedForTarget(
    { hasHand: false, predictedSign: null, confidence: 0 },
    'Uma',
  );
  assert.equal(noHand.accepted, false);
  assert.equal(noHand.reason, 'no_hand');

  const wrongSign = isFrameAcceptedForTarget(
    { hasHand: true, predictedSign: 'Tatsu', confidence: 0.92 },
    'Uma',
  );
  assert.equal(wrongSign.accepted, false);
  assert.equal(wrongSign.reason, 'wrong_sign');
});

test('holding valid sign for 1 second advances step and completes multi-sign jutsu', () => {
  let state = createInitialTrainingState(['Uma', 'Tora', 'Mi']);
  let now = 1000;

  // Initialize first frame
  let res = evaluatePredictionStep(
    state,
    { hasHand: true, predictedSign: 'Uma', confidence: 0.72 },
    now,
  );
  state = res.nextState;
  assert.equal(res.stepAdvanced, false);
  assert.equal(res.isTargetMatched, true);

  // Advance in 200ms increments up to 800ms -> should NOT advance yet
  for (let i = 0; i < 4; i++) {
    now += 200;
    res = evaluatePredictionStep(
      state,
      { hasHand: true, predictedSign: 'Uma', confidence: 0.78 },
      now,
    );
    state = res.nextState;
    assert.equal(res.stepAdvanced, false);
  }
  assert.equal(state.holdElapsedMs, 800);

  // Next 200ms reaches 1000ms -> step 1 locks in and advances to Tora
  now += 200;
  res = evaluatePredictionStep(
    state,
    { hasHand: true, predictedSign: 'Uma', confidence: 0.85 },
    now,
  );
  state = res.nextState;
  assert.equal(res.stepAdvanced, true);
  assert.equal(res.lockedSign, 'Uma');
  assert.equal(res.jutsuCompleted, false);
  assert.equal(state.currentStepIndex, 1);
  assert.equal(state.holdElapsedMs, 0);

  // Low confidence on Tora (28%) must NOT accumulate hold time
  now += 200;
  res = evaluatePredictionStep(
    state,
    { hasHand: true, predictedSign: 'Tora', confidence: 0.28 },
    now,
  );
  state = res.nextState;
  assert.equal(res.isTargetMatched, false);
  assert.equal(res.rejectionReason, 'low_confidence');
  assert.equal(state.holdElapsedMs, 0);

  // Hold Tora for 1000ms (5 ticks of 200ms)
  for (let i = 0; i < 5; i++) {
    now += 200;
    res = evaluatePredictionStep(
      state,
      { hasHand: true, predictedSign: 'Tora', confidence: 0.65 },
      now,
    );
    state = res.nextState;
  }
  assert.equal(res.stepAdvanced, true);
  assert.equal(res.lockedSign, 'Tora');
  assert.equal(state.currentStepIndex, 2);

  // Hold final sign Mi for 1000ms -> completes jutsu
  for (let i = 0; i < 5; i++) {
    now += 200;
    res = evaluatePredictionStep(
      state,
      { hasHand: true, predictedSign: 'Mi', confidence: 0.55 },
      now,
    );
    state = res.nextState;
  }
  assert.equal(res.stepAdvanced, true);
  assert.equal(res.lockedSign, 'Mi');
  assert.equal(res.jutsuCompleted, true);
  assert.equal(state.completed, true);
});

test('brief drop within jitter grace keeps hold progress, longer drop resets hold timer', () => {
  let state = createInitialTrainingState(['Tora']);
  let now = 5000;

  // Build 600ms of hold (mid-hold, under 1000ms completion)
  for (let i = 0; i <= 3; i++) {
    const res = evaluatePredictionStep(
      state,
      { hasHand: true, predictedSign: 'Tora', confidence: 0.8 },
      now + i * 200,
    );
    state = res.nextState;
  }
  assert.equal(state.holdElapsedMs, 600);

  // 200ms drop (< 350ms grace) retains 600ms
  const dropShort = evaluatePredictionStep(
    state,
    { hasHand: true, predictedSign: 'Tora', confidence: 0.2 },
    now + 800,
  );
  state = dropShort.nextState;
  assert.equal(state.holdElapsedMs, 600);

  // Another 250ms drop (total 450ms > 350ms grace) resets to 0
  const dropLong = evaluatePredictionStep(
    state,
    { hasHand: true, predictedSign: 'Tora', confidence: 0.2 },
    now + 1050,
  );
  state = dropLong.nextState;
  assert.equal(state.holdElapsedMs, 0);
});

test('all 12 zodiac signs map 1-to-1 with model labels and every jutsu sequence is valid', () => {
  assert.equal(ZODIAC_SIGNS.length, 12);
  assert.equal(MODEL_LABELS_ORDER.length, 12);

  for (const label of MODEL_LABELS_ORDER) {
    assert.ok(ZODIAC_BY_ID[label], `Missing zodiac mapping for model label ${label}`);
  }

  for (const jutsu of JUTSUS) {
    assert.ok(jutsu.sequence.length >= 2, `Jutsu ${jutsu.id} should have at least 2 signs`);
    for (const signId of jutsu.sequence) {
      assert.ok(ZODIAC_BY_ID[signId], `Invalid sign ${signId} in jutsu ${jutsu.id}`);
    }
  }
});

test('every jutsu resolves to verified online anime audio and smoke sprite assets', async () => {
  const { AUDIO_RESOURCES, SMOKE_SPRITE_SETS, getJutsuAudioPlan } = await import(
    '../data/vfxResources'
  );

  assert.equal(AUDIO_RESOURCES.handSealsOgg.length, 3);
  assert.equal(SMOKE_SPRITE_SETS.length, 3);
  for (const set of SMOKE_SPRITE_SETS) {
    assert.equal(set.length, 5);
    for (const url of set) {
      assert.ok(url.startsWith('https://cdn.jsdelivr.net/gh/'), `Invalid sprite URL ${url}`);
    }
  }

  for (const jutsu of JUTSUS) {
    const plan = getJutsuAudioPlan(jutsu.element, jutsu.vfxVariant);
    assert.ok(
      plan.primaryUrl.startsWith('https://cdn.jsdelivr.net/gh/'),
      `Invalid primary audio URL for ${jutsu.id}`,
    );
    assert.ok(plan.primaryVolume > 0 && plan.primaryVolume <= 1);
  }
});
