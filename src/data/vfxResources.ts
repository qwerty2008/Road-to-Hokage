import type { Jutsu, JutsuElement } from './jutsus';

/**
 * Verified online anime audio & sprite resources hosted via jsDelivr CDN (HTTP 200, CORS enabled).
 */
export const AUDIO_RESOURCES = {
  // Alternating Naruto hand-seal pitches (with MP3 fallback for Safari)
  handSealsOgg: [
    'https://cdn.jsdelivr.net/gh/sekwah41/Naruto-Mod@master/src/main/resources/assets/narutomod/sounds/jutsu/seal_a.ogg',
    'https://cdn.jsdelivr.net/gh/sekwah41/Naruto-Mod@master/src/main/resources/assets/narutomod/sounds/jutsu/seal_b.ogg',
    'https://cdn.jsdelivr.net/gh/sekwah41/Naruto-Mod@master/src/main/resources/assets/narutomod/sounds/jutsu/seal_c.ogg',
  ],
  handSealMp3Fallback:
    'https://cdn.jsdelivr.net/gh/cprobbie/tic-tac-toe-game@master/sounds/jutsu_finger.mp3',
  hyoshigiClapper:
    'https://cdn.jsdelivr.net/gh/MicroClub-USTHB/JutsuHandSigns@main/web/public/sfx/hyoshigi.wav',
  sealCompleteChime:
    'https://cdn.jsdelivr.net/gh/bunkerapps/Jutsu-Hero@main/public/assets/audio/sfx/hit_perfect.wav',

  // Jutsu & elemental authentic anime clips (MP3 / WAV — full cross-browser support)
  jutsuCastImpact:
    'https://cdn.jsdelivr.net/gh/cprobbie/tic-tac-toe-game@master/sounds/Jutsu2.mp3',
  jutsuClassic:
    'https://cdn.jsdelivr.net/gh/ben-tiki/naruto-handsign-recognition@main/assets/audio/jutsu.mp3',
  katonFire:
    'https://cdn.jsdelivr.net/gh/cprobbie/tic-tac-toe-game@master/sounds/Katon_Jutsu.mp3',
  chidoriLightning:
    'https://cdn.jsdelivr.net/gh/cprobbie/tic-tac-toe-game@master/sounds/chidori.mp3',
  kageBunshin:
    'https://cdn.jsdelivr.net/gh/cprobbie/tic-tac-toe-game@master/sounds/Kage_Bunshin.mp3',
  summonSmokePoof:
    'https://cdn.jsdelivr.net/gh/nirajmchauhan/naruto@master/soundtracks/summon.wav',
  dotonEarth:
    'https://cdn.jsdelivr.net/gh/cprobbie/tic-tac-toe-game@master/sounds/Doton_Jutsu.mp3',
  windSwirl:
    'https://cdn.jsdelivr.net/gh/nirajmchauhan/naruto@master/soundtracks/rasen-shuriken.mp3',
  waterCast:
    'https://cdn.jsdelivr.net/gh/cprobbie/tic-tac-toe-game@master/sounds/Kakashi_Jutsu2.mp3',
  iceCast:
    'https://cdn.jsdelivr.net/gh/cprobbie/tic-tac-toe-game@master/sounds/Kakashi_Jutsu.mp3',
} as const;

/**
 * Real multi-frame anime white smoke poof PNG sprite sequences (5 frames x 3 styles)
 * sourced from nasha-wanich/naruto-shadow-clone-jutsu via jsDelivr CDN.
 */
export const SMOKE_SPRITE_SETS: readonly (readonly string[])[] = [
  [1, 2, 3, 4, 5].map(
    (frame) =>
      `https://cdn.jsdelivr.net/gh/nasha-wanich/naruto-shadow-clone-jutsu@main/assets/smoke_1/${frame}.png`,
  ),
  [1, 2, 3, 4, 5].map(
    (frame) =>
      `https://cdn.jsdelivr.net/gh/nasha-wanich/naruto-shadow-clone-jutsu@main/assets/smoke_2/${frame}.png`,
  ),
  [1, 2, 3, 4, 5].map(
    (frame) =>
      `https://cdn.jsdelivr.net/gh/nasha-wanich/naruto-shadow-clone-jutsu@main/assets/smoke_3/${frame}.png`,
  ),
];

export interface JutsuAudioPlan {
  primaryUrl: string;
  secondaryUrl?: string;
  secondaryDelayMs?: number;
  primaryVolume: number;
  secondaryVolume?: number;
  maxDurationMs?: number;
}

/**
 * Maps each Naruto jutsu element / variant to its closest authentic anime audio cue pair.
 */
export function getJutsuAudioPlan(
  element: JutsuElement,
  vfxVariant?: Jutsu['vfxVariant'],
): JutsuAudioPlan {
  if (vfxVariant === 'shadow_clone' || element === 'shadow') {
    return {
      primaryUrl: AUDIO_RESOURCES.kageBunshin,
      secondaryUrl: AUDIO_RESOURCES.summonSmokePoof,
      secondaryDelayMs: 280,
      primaryVolume: 0.78,
      secondaryVolume: 0.58,
      maxDurationMs: 3600,
    };
  }

  if (element === 'fire') {
    return {
      primaryUrl: AUDIO_RESOURCES.katonFire,
      secondaryUrl: AUDIO_RESOURCES.jutsuCastImpact,
      secondaryDelayMs: 0,
      primaryVolume: 0.76,
      secondaryVolume: 0.45,
      maxDurationMs: 3600,
    };
  }

  if (element === 'lightning') {
    return {
      primaryUrl: AUDIO_RESOURCES.chidoriLightning,
      secondaryUrl: AUDIO_RESOURCES.jutsuCastImpact,
      secondaryDelayMs: 0,
      primaryVolume: 0.78,
      secondaryVolume: 0.42,
      maxDurationMs: 3600,
    };
  }

  if (element === 'earth') {
    return {
      primaryUrl: AUDIO_RESOURCES.dotonEarth,
      secondaryUrl: AUDIO_RESOURCES.summonSmokePoof,
      secondaryDelayMs: 180,
      primaryVolume: 0.78,
      secondaryVolume: 0.48,
      maxDurationMs: 3600,
    };
  }

  if (element === 'wind') {
    return {
      primaryUrl: AUDIO_RESOURCES.windSwirl,
      secondaryUrl: AUDIO_RESOURCES.jutsuCastImpact,
      secondaryDelayMs: 0,
      primaryVolume: 0.62,
      secondaryVolume: 0.5,
      maxDurationMs: 3300,
    };
  }

  if (element === 'ice') {
    return {
      primaryUrl: AUDIO_RESOURCES.iceCast,
      secondaryUrl: AUDIO_RESOURCES.sealCompleteChime,
      secondaryDelayMs: 140,
      primaryVolume: 0.72,
      secondaryVolume: 0.45,
      maxDurationMs: 3500,
    };
  }

  // Water (tidal_wave, water_dragon, fog)
  return {
    primaryUrl: AUDIO_RESOURCES.waterCast,
    secondaryUrl: AUDIO_RESOURCES.jutsuClassic,
    secondaryDelayMs: 120,
    primaryVolume: 0.72,
    secondaryVolume: 0.45,
    maxDurationMs: 3600,
  };
}
