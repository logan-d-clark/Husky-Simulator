import { describe, it, expect } from 'vitest';
import {
  DIFFICULTIES,
  DEFAULT_DIFFICULTY,
  getDifficultySettings,
  banditDelaySeconds,
  type Difficulty,
} from '../src/config/difficulty';
import { config, resetConfig } from '../src/config/gameConfig';

// Easiest to hardest. Every progression below is checked along this order, so
// re-tuning a number cannot silently break the ladder's shape.
const LADDER: Difficulty[] = ['puppy', 'husky', 'wolf', 'blizzlord'];
const pairs = LADDER.slice(1).map((d, i) => [LADDER[i], d] as const);

describe('difficulty registry', () => {
  it('defines the four levels in menu order', () => {
    expect(Object.keys(DIFFICULTIES)).toEqual(LADDER);
  });

  it('tunes the opposition only — no knob for the player tools or his legs', () => {
    // The design rule for this ladder: the player gets the SAME item drop rate
    // and the SAME movement speed at every level, and the challenge comes from
    // the opposition instead. Item drops live in gameConfig and Blizzard's step
    // is `1000 / SIM_HZ`, neither of which this registry can reach — so the way
    // that rule gets broken is someone adding a field here. Then this fails.
    for (const d of LADDER) {
      expect(Object.keys(DIFFICULTIES[d]).sort(), d).toEqual([
        'banditDelayMultiplier',
        'chiSpeedMultiplier',
        'fogOfWar',
        'peeSensitivityMultiplier',
        'subtitle',
      ]);
    }
  });

  it('leaves puppy exactly as it was', () => {
    const s = getDifficultySettings('puppy');
    expect(s.subtitle).toBe('Normal');
    expect(s.chiSpeedMultiplier).toBe(2); // Bandit at half Blizzard's speed
    expect(s.fogOfWar).toBe(false);
    expect(s.peeSensitivityMultiplier).toBe(1); // yards as tolerant as they ever were
    expect(banditDelaySeconds('puppy')).toBe(180); // three minutes
  });

  it('gives only blizzlord the fog of war', () => {
    for (const d of LADDER) expect(getDifficultySettings(d).fogOfWar, d).toBe(d === 'blizzlord');
  });

  it('defaults to puppy', () => {
    expect(DEFAULT_DIFFICULTY).toBe('puppy');
    expect(getDifficultySettings(DEFAULT_DIFFICULTY)).toEqual(DIFFICULTIES.puppy);
  });

  it('falls back to the default settings for an unknown difficulty', () => {
    expect(getDifficultySettings(undefined as unknown as Difficulty)).toEqual(
      DIFFICULTIES[DEFAULT_DIFFICULTY],
    );
    expect(getDifficultySettings('impossible' as Difficulty)).toEqual(DIFFICULTIES[DEFAULT_DIFFICULTY]);
  });
});

describe('the ladder gets harder in one direction only', () => {
  it("closes the gap on Bandit's speed, level by level", () => {
    for (const [easier, harder] of pairs) {
      // Lower multiplier = shorter per-tile duration = faster rival.
      expect(getDifficultySettings(harder).chiSpeedMultiplier, `${harder} vs ${easier}`).toBeLessThanOrEqual(
        getDifficultySettings(easier).chiSpeedMultiplier,
      );
    }
  });

  it('has Bandit slower than Blizzard, level with him at wolf, faster at blizzlord', () => {
    expect(getDifficultySettings('puppy').chiSpeedMultiplier).toBeGreaterThan(1);
    expect(getDifficultySettings('husky').chiSpeedMultiplier).toBeGreaterThan(1);
    expect(getDifficultySettings('wolf').chiSpeedMultiplier).toBe(1);
    expect(getDifficultySettings('blizzlord').chiSpeedMultiplier).toBeLessThan(1);
  });

  it('shortens the head start to nothing by wolf', () => {
    for (const [easier, harder] of pairs) {
      expect(banditDelaySeconds(harder), `${harder} vs ${easier}`).toBeLessThanOrEqual(
        banditDelaySeconds(easier),
      );
    }
    expect(banditDelaySeconds('husky')).toBeGreaterThan(0); // still a reprieve
    expect(banditDelaySeconds('wolf')).toBe(0); // none from here on
    expect(banditDelaySeconds('blizzlord')).toBe(0);
  });

  it('makes every yard touchier about pee as the level rises', () => {
    for (const [easier, harder] of pairs) {
      expect(
        getDifficultySettings(harder).peeSensitivityMultiplier,
        `${harder} vs ${easier}`,
      ).toBeGreaterThan(getDifficultySettings(easier).peeSensitivityMultiplier);
    }
  });
});

describe('banditDelaySeconds', () => {
  it('scales the live config base by the difficulty multiplier', () => {
    for (const d of LADDER) {
      expect(banditDelaySeconds(d)).toBe(config.BANDIT_DELAY_SECONDS * DIFFICULTIES[d].banditDelayMultiplier);
    }
  });

  it('follows a dev-panel edit to the base', () => {
    const before = banditDelaySeconds('husky');
    config.BANDIT_DELAY_SECONDS *= 2;
    expect(banditDelaySeconds('husky')).toBe(before * 2);
    resetConfig();
  });

  it('stays at no-reprieve however the base is tuned', () => {
    // A zero multiplier has to mean zero at any base, or the "he is out at the
    // buzzer" levels would quietly grow a head start from a dev-panel edit.
    config.BANDIT_DELAY_SECONDS = 600;
    expect(banditDelaySeconds('wolf')).toBe(0);
    expect(banditDelaySeconds('blizzlord')).toBe(0);
    resetConfig();
  });

  it('falls back to the default difficulty for an unknown level', () => {
    expect(banditDelaySeconds('nonsense' as Difficulty)).toBe(banditDelaySeconds(DEFAULT_DIFFICULTY));
  });
});
