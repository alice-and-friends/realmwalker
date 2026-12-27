import {slug} from "../lib/util";
import {TypedText} from "./typed-text";

export interface MonsterAttack {
  key: string
  name: string
  description: TypedText
}

export class Monster {
  id: number
  name: string
  slug: string
  classification: string
  description: string
  icon: string
  level: number
  items: any
  // Only in the compendium
  hp?: number
  defense?: number
  minDamage?: number
  maxDamage?: number
  attacks: MonsterAttack[]
  immunities: string[] // Damage types
  resistances: string[]
  spawnTime?: 'day' | 'night' | null // null: any time
  autoSpawn?: boolean
  dropsGold?: boolean

  constructor(data: any) {
    this.id = data.id;
    this.name = data.name;
    this.slug = slug(data.name)
    this.classification = data.classification;
    this.description = data.description;
    this.icon = `/assets/icon/monster/${this.slug}.svg`;
    this.level = data.level;
    this.items = data.items;
    this.hp = data.hp;
    this.defense = data.defense;
    this.minDamage = data.minDamage;
    this.maxDamage = data.maxDamage;
    this.attacks = data.attacks ?? [];
    this.immunities = data.immunities ?? [];
    this.resistances = data.resistances ?? [];
    this.spawnTime = data.spawnTime;
    this.autoSpawn = data.autoSpawn;
    this.dropsGold = data.dropsGold;
  }
}
