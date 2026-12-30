import {TextPart, TypedText} from "./typed-text";

export const FLEE = 'flee'

// Something the player can do this turn. Several can share a key (one per kind of potion).
export class PlayerAction {
  key!: string
  name!: string
  description!: string
  descriptionParts?: TextPart[]
  announcement!: TypedText // The line its turn starts with, as it will be in the log
  inventoryItemId!: string | null
  disabled!: boolean

  constructor(data: any) {
    this.key = data.key
    this.name = data.name
    this.description = data.description ?? ''
    this.descriptionParts = data.descriptionParts
    this.announcement = data.announcement
    this.inventoryItemId = data.inventoryItemId ?? null
    this.disabled = !!data.disabled
  }
}
