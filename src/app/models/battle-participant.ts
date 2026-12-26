export class Condition {
  name: string
  stacks: number

  constructor(data: any) {
    this.name = data.name
    this.stacks = data.stacks
  }
}

export class BattleParticipant {
  id!: string
  name!: string
  type!: string
  isAPlayer!: boolean
  isCurrentUser!: boolean
  conditions!: Condition[]
  hp!: number
  maxHp!: number

  constructor(data: any) {
    this.id = data.id
    this.name = data.name
    this.type = data.type
    this.isAPlayer = data.isAPlayer
    this.isCurrentUser = data.isCurrentUser
    this.conditions = data.conditions || []
    this.hp = data.hp
    this.maxHp = data.maxHp
  }
}
