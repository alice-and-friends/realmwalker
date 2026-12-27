import {Item} from "./item";

export class InventoryItem extends Item {
  itemId: string;
  equipped: boolean;
  quantity: number; // How many this stack holds
  stackable: boolean;

  constructor(data: any) {
    super(data);

    this.itemId = data.itemId;
    this.type = data.itemType;
    this.equipped = data.equipped;
    this.quantity = data.quantity ?? 1;
    this.stackable = !!data.stackable;
  }
}
