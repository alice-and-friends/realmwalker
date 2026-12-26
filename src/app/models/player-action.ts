import {TextPart} from "./typed-text";

export const FLEE = 'flee'

// Something the player can do this turn. Several can share a key (one per kind of potion).
export class PlayerAction {
  key!: string
  name!: string
  description!: string
  descriptionParts?: TextPart[]
  inventoryItemId!: string | null
  disabled!: boolean

  constructor(data: any) {
    this.key = data.key
    this.name = data.name
    this.description = data.description ?? ''
    this.descriptionParts = data.descriptionParts
    this.inventoryItemId = data.inventoryItemId ?? null
    this.disabled = !!data.disabled
  }
}
