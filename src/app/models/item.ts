import {Monster} from "./monster"

export enum RarityGrade {
  Always = 'always',
  VeryCommon = 'very_common',
  Common = 'common',
  Uncommon = 'uncommon',
  Rare = 'rare',
  Epic = 'epic',
  Legendary = 'legendary',
}
// Item::WEAPON_TYPES in the API. They share a slot, so only one can be worn.
export const WEAPON_TYPES = ['melee_weapon', 'ranged_weapon'];

export function isWeapon({type}: {type: string}): boolean {
  return WEAPON_TYPES.includes(type);
}

export class Item {
  id: string
  type: string
  twoHanded?: boolean
  name: string
  icon: string
  rarity: RarityGrade | string
  equipable: boolean
  bonuses: string[]
  droppedBy?: Monster[]
  value?: number
  dropMaxAmount?: number
  attack!: number
  defense!: number
  weaponAbility?: string

  constructor(data: any) {
    this.id = data.id
    this.type = data.type
    this.twoHanded = data.twoHanded
    this.name = data.name
    this.icon = `/assets/icon/item/${data.icon}.svg`
    this.rarity = data.rarity?.replace('_', ' ')
    this.equipable = data.equipable
    this.bonuses = data.bonuses
    this.droppedBy = data.droppedBy
    this.value = data.value
    this.dropMaxAmount = data.dropMaxAmount
    this.attack = data.attack
    this.defense = data.defense
    this.weaponAbility = data.weaponAbility
  }
}
