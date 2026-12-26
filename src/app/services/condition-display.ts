import {ActiveCondition} from "../models/user";

// Pure functions behind the conditions on the map header (HpBarComponent). The battle screen shares the icons.

export interface VisibleCondition {
  key: string;
  name: string;
  icon: string;
  damageType: string | null; // For its color (theme/damage-types.scss)
  stacks: string | null; // "×2", null for a single one
  timeLeft: string | null; // null if it never expires. "paused" in a battle.
  blocksRegeneration: boolean;
}

const ICONS = new Map([
  ['poison', '/assets/icon/damage-type/poison.svg'],
  ['bleeding', '/assets/icon/condition/bleeding.svg'],
  ['regeneration', '/assets/icon/damage-type/healing.svg'],
]);
const UNKNOWN_ICON = '/assets/icon/condition/unknown.svg';

export function conditionIcon(key: string): string {
  return ICONS.get(key) ?? UNKNOWN_ICON;
}

// "×2", null for a single one
export function formatStacks(stacks: number): string | null {
  return stacks > 1 ? `×${stacks}` : null;
}

// The conditions still active elapsedMs after the response with them arrived. One that runs out here is dropped
// without waiting for the server, which HpRefreshService asks at about the same time.
export function visibleConditions(conditions: ActiveCondition[] | undefined, elapsedMs: number, paused = false): VisibleCondition[] {
  const elapsedSeconds = Math.max(elapsedMs, 0) / 1_000;
  return (conditions ?? [])
    .filter(({expiresInSeconds}) => expiresInSeconds === null || expiresInSeconds > elapsedSeconds)
    .map(({key, name, damageType, stacks, expiresInSeconds, blocksRegeneration}) => ({
      key,
      name,
      icon: conditionIcon(key),
      damageType,
      stacks: formatStacks(stacks),
      timeLeft: paused ? 'paused' : expiresInSeconds === null ? null : formatTimeLeft(expiresInSeconds - elapsedSeconds),
      blocksRegeneration,
    }));
}

// "24 s", or "4 min" from a minute up. Rounded up.
export function formatTimeLeft(secondsLeft: number): string {
  const seconds = Math.ceil(secondsLeft);
  return seconds < 60 ? `${seconds} s` : `${Math.ceil(seconds / 60)} min`;
}

// In px, matching hp-bar.component.scss
const ICON_WIDTH = 22; // With its gap
const HALF_NUMBERS_WIDTH = 40; // "100 / 100" in the centre, with some air
const SIDE_PADDING = 6;

// How many icons fit left of the numbers in a bar of this width. If not all do, one place goes to the "+2".
export function iconsThatFit(count: number, barWidth: number): number {
  const places = Math.max(Math.floor((barWidth / 2 - HALF_NUMBERS_WIDTH - SIDE_PADDING) / ICON_WIDTH), 1);
  return count <= places ? count : places - 1;
}
