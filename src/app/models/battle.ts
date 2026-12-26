import {BattleTurn} from "./battle-turn";
import {BattleParticipant} from "./battle-participant";

export enum BattleStatus {
  Ongoing = 'ongoing',
  Completed = 'completed',
  Abandoned = 'abandoned',
}

export class Battle {
  id!: string
  status!: BattleStatus
  turns!: any // TODO: Implement 'ActionRecord' class or similar, BattleTurn[]
  nextStep?: string
  yourTurn!: boolean
  availableActions?: any
  player!: BattleParticipant
  opponent!: BattleParticipant

  constructor(data: any) {
    this.id = data.id
    this.status = data.status
    this.player = new BattleParticipant(data.player)
    this.opponent = new BattleParticipant(data.opponent)
    this.nextStep = data.nextStep
    this.yourTurn = data.yourTurn
    this.availableActions = data.availableActions
    this.turns = data.turns // .map((turn: any) => new BattleTurn(turn));
  }
}
