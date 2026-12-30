import {BattleParticipant} from "./battle-participant";
import {LootContainer} from "./loot-container";
import {FLEE, PlayerAction} from "./player-action";
import {TextPart, TypedText} from "./typed-text";
import {Death} from "./user";

export enum BattleStatus {
  Ongoing = 'ongoing',
  Completed = 'completed',
  Abandoned = 'abandoned',
}

export type BattleEndReason = 'won' | 'lost' | 'fled' | 'abandoned'

export interface BattleLogTurn {
  turn: number
  lines: TypedText[]
}

export interface BattleRewards {
  xpGained: number
  levelBefore: number
  levelAfter: number
  loot?: LootContainer // Missing if the player did no damage, and when the API is older
}

export class Battle {
  id!: number
  status!: BattleStatus
  endReason!: BattleEndReason | null
  turn!: number
  player!: BattleParticipant
  opponent!: BattleParticipant | null // Null once its monster spawn is gone
  availableActions!: PlayerAction[]
  log!: BattleLogTurn[]
  death!: Death | null // The player died in this battle. They may have respawned since.
  rewards!: BattleRewards | null // For a win. Null also when the API is older.
  endedAt!: string | null // As rewards, for every end

  constructor(data: any) {
    this.id = data.id
    this.status = data.status
    this.endReason = data.endReason ?? null
    this.turn = data.turn
    this.player = new BattleParticipant(data.player)
    this.opponent = data.opponent ? new BattleParticipant(data.opponent) : null
    this.availableActions = (data.availableActions || []).map((action: any) => new PlayerAction(action))
    this.log = data.log || []
    this.death = data.death ?? null
    this.rewards = data.rewards ?? null
    if (this.rewards?.loot) this.rewards = {...this.rewards, loot: new LootContainer(this.rewards.loot)}
    this.endedAt = data.endedAt ?? null
  }

  get ended(): boolean {
    return this.status !== BattleStatus.Ongoing
  }

  get moves(): PlayerAction[] {
    return this.availableActions.filter(action => action.key !== FLEE)
  }

  get flee(): PlayerAction | undefined {
    return this.availableActions.find(action => action.key === FLEE)
  }
}

// One thing that happened in a turn, and both fighters right after it
export class BattleEvent {
  text!: string
  parts?: TextPart[]
  player: any
  opponent: any

  constructor(data: any) {
    this.text = data.text
    this.parts = data.parts
    this.player = data.player
    this.opponent = data.opponent
  }
}

export class BattleTurnResult {
  battle!: Battle
  events!: BattleEvent[]

  constructor(data: any) {
    this.battle = new Battle(data.battle)
    this.events = (data.events || []).map((event: any) => new BattleEvent(event))
  }
}
