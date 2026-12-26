import {ActiveCondition, Hp} from "../../../models/user";

// "You are still poisoned. At this rate it kills you in about 12 seconds." Null when the server doesn't expect the
// conditions to kill the player. elapsedMs: since the response with these arrived
export function deathWarning(hp: Hp, conditions: ActiveCondition[], elapsedMs: number): string | null {
  if (hp.diesInSeconds == null || hp.current <= 0) return null;

  const elapsedSeconds = Math.max(elapsedMs, 0) / 1_000;
  const names = conditions
    .filter(({harmful, expiresInSeconds}) => harmful && (expiresInSeconds === null || expiresInSeconds > elapsedSeconds))
    .map(({name}) => name.toLowerCase());
  const still = names.length ? `You are still ${names.join(' and ')}. ` : '';
  const kills = names.length > 1 ? 'they kill' : 'it kills';
  // At 0 the server is being asked how it went
  return `${still}At this rate ${kills} you in about ${formatSeconds(Math.max(hp.diesInSeconds - elapsedSeconds, 1))}.`;
}

function formatSeconds(secondsLeft: number): string {
  const seconds = Math.ceil(secondsLeft);
  if (seconds < 60) return seconds === 1 ? '1 second' : `${seconds} seconds`;
  const minutes = Math.round(seconds / 60);
  return minutes === 1 ? '1 minute' : `${minutes} minutes`;
}
