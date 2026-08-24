import type { OwnerData } from '../data/owners';

export class Owner {
  id: number;
  affection: number;
  sensitivity: number;
  /** Sensitivity to pee only — the household's own, scaled by the difficulty.
   *  Baked in at construction rather than threaded through every pee call site,
   *  because a registry is built per round and the difficulty cannot change
   *  mid-round. Poop deliberately keeps the unscaled `sensitivity`. */
  peeSensitivity: number;
  treatRateBase: number;
  name: string;

  constructor(d: OwnerData, peeSensitivityMultiplier = 1) {
    this.id = d.id;
    this.affection = d.affection;
    this.sensitivity = d.sensitivity;
    this.peeSensitivity = d.sensitivity * peeSensitivityMultiplier;
    this.treatRateBase = d.treatRateBase;
    this.name = d.name;
  }

  get treatRateActive(): number {
    return this.treatRateBase * (this.affection / 25);
  }
}
