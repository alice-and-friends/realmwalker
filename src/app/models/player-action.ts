export const FLEE = 'flee'

// Something the player can do this turn. Several can share a key (one per kind of potion).
export class PlayerAction {
  key!: string
  name!: string
  description!: string
  inventoryItemId!: string | null
  disabled!: boolean

  constructor(data: any) {
    this.key = data.key
    this.name = data.name
    this.description = data.description ?? ''
    this.inventoryItemId = data.inventoryItemId ?? null
    this.disabled = !!data.disabled
  }
}
