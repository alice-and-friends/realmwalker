// What the page Damage Types and Conditions in Storybook lists. The game doesn't use this file: the API defines the types and
// conditions (DamageTypes and ConditionTypes), and theme/damage-types.scss has the colors.

export interface DamageType {
  key: string;
  group: 'physical' | 'other' | 'not damage';
  canBeResisted: boolean; // Monsters can be immune or resistant to it
  hasIcon: boolean;
}

const physical = (key: string): DamageType => ({key, group: 'physical', canBeResisted: true, hasIcon: true});
const other = (key: string): DamageType => ({key, group: 'other', canBeResisted: true, hasIcon: true});

export const DAMAGE_TYPES: DamageType[] = [
  physical('bludgeoning'),
  physical('piercing'),
  physical('slashing'),
  physical('bleeding'),
  other('poison'),
  other('necrotic'),
  other('fire'),
  other('cold'),
  other('electric'),
  other('acid'),
  other('radiant'),
  other('psychic'),
  {key: 'life-drain', group: 'other', canBeResisted: false, hasIcon: false},
  {key: 'healing', group: 'not damage', canBeResisted: false, hasIcon: true},
];

export interface ConditionType {
  key: string;
  name: string; // On chips and in lists
  noun: string; // In sentences: "You are free of poison."
  state: string; // "You are poisoned."
  damageType: string;
  harmful: boolean;
  maxStacks: number;
  seconds: number | null; // How long it lasts outside battle. Null: until it is removed
  blocksRegeneration: boolean;
}

export const CONDITION_TYPES: ConditionType[] = [
  {key: 'poison', name: 'Poisoned', noun: 'poison', state: 'poisoned', damageType: 'poison', harmful: true, maxStacks: 5, seconds: 40, blocksRegeneration: false},
  {key: 'bleeding', name: 'Bleeding', noun: 'bleeding', state: 'bleeding', damageType: 'bleeding', harmful: true, maxStacks: 3, seconds: 20, blocksRegeneration: true},
  {key: 'regeneration', name: 'Regeneration', noun: 'regeneration', state: 'affected by regeneration', damageType: 'healing', harmful: false, maxStacks: 1, seconds: null, blocksRegeneration: false},
];
