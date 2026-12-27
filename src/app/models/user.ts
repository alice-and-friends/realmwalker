export interface UserPreferences {
  sound: boolean,
  music: boolean,
  developer: boolean,
  itemFrames: string,
  dungeonLevels: boolean,
}
// HP as the server settled it for this response. The rates and times count from when it arrived (hp-prediction.ts).
export interface Hp {
  current: number;
  max: number;
  regenPerHour: number; // In effect right now: 0 in battle, at 0 HP, at max HP and while a condition blocks it
  progress: number; // Fraction (0 to 1) towards the next point
  nextChangeInSeconds: number | null; // Until a condition next ticks or expires
  diesInSeconds?: number | null; // Until the active conditions kill the player if nothing else happens. Null if they won't. Missing when the API is older.
}
// One per condition type active on the player (several sources are added up)
export interface ActiveCondition {
  key: string;
  name: string;
  harmful: boolean;
  damageType: string | null; // Of the damage it does, or 'healing'. Null if it does neither.
  stacks: number;
  expiresInSeconds: number | null; // Null if it never expires or its clock is paused (in battle)
  blocksRegeneration: boolean;
}
// What dying cost
export interface Death {
  xpLost: number;
  levelBefore: number;
  levelAfter: number;
  itemsLost: { name: string, quantity: number, text: string }[]; // text: "3 Small Emeralds", or only the name for one
  amuletUsed: string | null; // Its name
  diedAt: string;
}
// The battle that the player is in
export interface ActiveBattle {
  id: number;
  opponentType: 'dungeon' | 'user';
  opponentId: string;
  opponentName: string | null;
  opponentIcon?: string | null; // As BattleParticipant.icon. Missing when the API is older.
}
export interface User {
  id: string;
  email: string;
  name: string;
  base: null|object;
  xpLevelReport: {
    xp: number,
    level: number,
    nextLevelAt: number,
    toNextLevel: number,
    nextLevelProgress: number,
  };
  hp?: Hp; // Missing when the API is older than this field
  conditions?: ActiveCondition[]; // As hp
  dead?: boolean; // As hp. Until the player respawns. Never during a battle.
  death?: Death | null; // Can be missing even when dead
  battle?: ActiveBattle | null; // UserService.battle is more up to date. Missing when the API is older.
  preferences: UserPreferences,
}
