import {slug} from "../lib/util";

export class Condition {
  key: string
  name: string
  damageType: string | null // As ActiveCondition
  stacks: number
  turnsLeft: number | null // Null if it never runs out

  constructor(data: any) {
    this.key = data.key
    this.name = data.name
    this.damageType = data.damageType ?? null
    this.stacks = data.stacks ?? 1
    this.turnsLeft = data.turnsLeft ?? null
  }
}

export class BattleParticipant {
  id!: string
  name!: string
  level!: number
  hp!: number
  maxHp!: number
  icon!: string | null
  conditions!: Condition[]

  constructor(data: any) {
    this.id = data.id
    this.name = data.name
    this.level = data.level
    this.hp = data.hp
    this.maxHp = data.maxHp
    this.icon = data.icon ?? null
    this.conditions = (data.conditions || []).map((condition: any) => new Condition(condition))
  }

  get defeated(): boolean {
    return this.hp <= 0
  }

  // Like other monster icons, named after the monster unless the server names one
  get monsterIcon(): string {
    return `/assets/icon/monster/${this.icon || slug(this.name)}.svg`
  }

  // The same fighter with the hp and conditions of a moment in the turn. Parts the server left out stay as they were.
  at(moment?: { hp?: number, conditions?: any[] }): BattleParticipant {
    return new BattleParticipant({
      ...this,
      hp: moment?.hp ?? this.hp,
      conditions: moment?.conditions ?? this.conditions,
    })
  }
}
