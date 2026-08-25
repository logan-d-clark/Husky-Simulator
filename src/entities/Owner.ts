import type { OwnerData } from '../data/owners';

export class Owner {
  id: number;
  affection: number;
  /** How much a drop of mess — pee or poop — costs this household's affection.
   *  The data figure scaled by the round's difficulty, baked in at construction
   *  rather than threaded through every call site, because a registry is built
   *  per round and the difficulty cannot change mid-round. */
  sensitivity: number;
  treatRateBase: number;
  name: string;

  constructor(d: OwnerData, sensitivityMultiplier = 1) {
    this.id = d.id;
    this.affection = d.affection;
    this.sensitivity = d.sensitivity * sensitivityMultiplier;
    this.treatRateBase = d.treatRateBase;
    this.name = d.name;
  }

  get treatRateActive(): number {
    return this.treatRateBase * (this.affection / 25);
  }
}
