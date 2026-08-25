import { config } from './gameConfig';

// Difficulty settings registry. Extensible: a new difficulty tweak is a new
// field on DifficultySettings with a value per level — no call-site rewiring,
// consumers just read the field they need off getDifficultySettings(d).
//
// What is DELIBERATELY not here is as load-bearing as what is. The player's
// tools and his own legs are constant across every level: item drop rate lives
// in gameConfig (ITEM_DROP_PER_TICK), and Blizzard's per-tile duration is
// `1000 / SIM_HZ` in GameScene with no difficulty term at all. The climb is
// meant to come entirely from the opposition — the same toolkit, used better.
// The registry-shape test in tests/difficulty.test.ts pins that.

export type Difficulty = 'puppy' | 'husky' | 'wolf' | 'blizzlord';

export interface DifficultySettings {
  /** Shown under the level name on the menu. */
  subtitle: string;
  /** Multiplier on the chihuahua's per-tile tween duration, relative to
   *  Blizzard's. Larger = slower rival: 2 = half Blizzard's speed, 1 = level
   *  with him, below 1 = Bandit is the faster dog. */
  chiSpeedMultiplier: number;
  /** Blizzlord: Blizzard only sees his line-of-sight field of view. */
  fogOfWar: boolean;
  /** Multiplier on BANDIT_DELAY_SECONDS — how long Bandit stays penned behind
   *  the Grumbles' gate at the start of a round. Larger = longer reprieve; 0
   *  means he is loose from the opening second. */
  banditDelayMultiplier: number;
  /** Multiplier on every household's sensitivity to mess — pee AND poop, which
   *  cost the same per drop. A neighbour finicky about one is finicky about the
   *  other. Scaling this is what makes a lawn's patience something you have to
   *  manage rather than a formality; it also drives the HUD's tolerance pips,
   *  so the meter reads true for the level being played. */
  sensitivityMultiplier: number;
}

// Key order is display order — MenuScene reads Object.keys(DIFFICULTIES).
export const DIFFICULTIES: Record<Difficulty, DifficultySettings> = {
  puppy: {
    subtitle: 'Normal',
    chiSpeedMultiplier: 2,
    fogOfWar: false,
    banditDelayMultiplier: 1.5, // 3 minutes
    sensitivityMultiplier: 1,
  },
  husky: {
    subtitle: 'Hard',
    chiSpeedMultiplier: 1.4,
    fogOfWar: false,
    banditDelayMultiplier: 0.75, // 90 seconds
    sensitivityMultiplier: 1.25,
  },
  wolf: {
    subtitle: 'Very Hard',
    chiSpeedMultiplier: 1, // level with Blizzard
    fogOfWar: false,
    banditDelayMultiplier: 0, // no reprieve — he is out at the buzzer
    sensitivityMultiplier: 1.5,
  },
  blizzlord: {
    subtitle: 'Brutal',
    chiSpeedMultiplier: 0.85, // the only level where he outruns you
    fogOfWar: true,
    banditDelayMultiplier: 0,
    sensitivityMultiplier: 2,
  },
};

export const DEFAULT_DIFFICULTY: Difficulty = 'puppy';

/** Resolve settings for a difficulty, falling back to the default for any
 *  value not in the registry (e.g. missing/stale scene-init data). */
export function getDifficultySettings(d: Difficulty): DifficultySettings {
  return DIFFICULTIES[d] ?? DIFFICULTIES[DEFAULT_DIFFICULTY];
}

/** How long Bandit stays penned this round: the live config base scaled by the
 *  difficulty's multiplier, so one dev-panel knob tunes all four levels at
 *  once while keeping their relative order. */
export function banditDelaySeconds(d: Difficulty): number {
  return config.BANDIT_DELAY_SECONDS * getDifficultySettings(d).banditDelayMultiplier;
}
