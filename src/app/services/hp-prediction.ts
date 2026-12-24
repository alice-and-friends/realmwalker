import {Hp} from "../models/user";

// Pure HP maths, used by HpBarComponent and HpRefreshService. The server settles HP on every request; between
// requests the client only predicts basic regeneration. Condition damage (poison, ...) is never predicted.

const SECONDS_PER_HOUR = 3600;
const EPSILON = 1e-9; // As on the server: sums of floats can land just below a whole point

export interface HpPrediction {
  current: number;
  max: number;
  secondsToNext: number | null; // null when not regenerating
  secondsToFull: number | null;
}

// elapsedMs: time since this hp was right (hpAnchor)
export function predictHp(hp: Hp, elapsedMs: number): HpPrediction {
  const {current, max, regenPerHour} = hp;
  const standingStill = {current, max, secondsToNext: null, secondsToFull: null};
  if (regenPerHour <= 0 || current >= max) return standingStill;

  const elapsedHours = Math.max(elapsedMs, 0) / 1000 / SECONDS_PER_HOUR;
  const gained = hp.progress + regenPerHour * elapsedHours;
  const points = Math.floor(gained + EPSILON);
  if (current + points >= max) return {...standingStill, current: max};

  const secondsPerPoint = SECONDS_PER_HOUR / regenPerHour;
  return {
    current: current + points,
    max,
    secondsToNext: Math.min(points + 1 - gained, 1) * secondsPerPoint,
    secondsToFull: (max - current - gained) * secondsPerPoint,
  };
}

const MAX_LATENCY_DIFFERENCE_MS = 2_000;

// The time to count this hp from: when its response arrived. Responses take varying time, so a slow one can look
// slightly behind what is already shown, and the number would step back and forth by 1. If the previous prediction
// is ahead by no more than that explains, the new hp is anchored earlier so it continues where the old one is.
// Any real difference (damage, healing, another rate) shows the server's value.
export function hpAnchor(previous: { hp: Hp, anchoredAt: number } | undefined, next: Hp, receivedAt: number): number {
  if (!previous || next.regenPerHour <= 0) return receivedAt;
  if (previous.hp.regenPerHour !== next.regenPerHour || previous.hp.max !== next.max) return receivedAt;

  const previousElapsedHours = (receivedAt - previous.anchoredAt) / 1000 / SECONDS_PER_HOUR;
  const shown = previous.hp.current + previous.hp.progress + previous.hp.regenPerHour * previousElapsedHours;
  const ahead = shown - (next.current + next.progress);
  const aheadMs = ahead / next.regenPerHour * SECONDS_PER_HOUR * 1000;
  return ahead > 0 && ahead < 1 && aheadMs <= MAX_LATENCY_DIFFERENCE_MS ? receivedAt - aheadMs : receivedAt;
}

const CHANGE_MARGIN_MS = 250; // So the change is due on the server when the request gets there
export const MIN_REFRESH_DELAY_MS = 2_000; // Conditions ticking out of phase share requests
const MAX_REFRESH_DELAY_MS = 60 * 60 * 1_000; // Also keeps far-off expiries within what setTimeout can hold
const FIRST_RETRY_MS = 15_000;
const MAX_RETRY_MS = 5 * 60 * 1_000;

// How long to wait before asking the server again, or null if nothing is due to change by itself.
// failures: how many refreshes in a row have failed
export function nextRefreshDelay(hp: Hp | undefined, elapsedMs: number, failures: number): number | null {
  if (hp?.nextChangeInSeconds == null) return null;

  const untilChange = hp.nextChangeInSeconds * 1_000 + CHANGE_MARGIN_MS - elapsedMs;
  const atLeast = failures > 0
    ? Math.min(FIRST_RETRY_MS * 2 ** (failures - 1), MAX_RETRY_MS)
    : MIN_REFRESH_DELAY_MS;
  return Math.min(Math.max(untilChange, atLeast), MAX_REFRESH_DELAY_MS);
}

// "3:12", or "1:03:12" from an hour up
export function formatCountdown(totalSeconds: number): string {
  const total = Math.ceil(totalSeconds);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor(total / 60) % 60;
  const seconds = String(total % 60).padStart(2, '0');
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}` : `${minutes}:${seconds}`;
}

// "48 s", "2 min 48 s" or "2 h 13 min", rounded up. The second number is padded so the text keeps its width.
export function formatDuration(totalSeconds: number): string {
  const seconds = Math.ceil(totalSeconds);
  if (seconds < 60) return `${seconds} s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ${String(seconds % 60).padStart(2, '0')} s`;

  const minutes = Math.ceil(seconds / 60);
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')} min`;
}
