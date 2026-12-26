import {Item, RarityGrade} from "./item";

const RARITIES: string[] = Object.values(RarityGrade); // From always to legendary

// What a won battle or a searched battle site gave. It is in the player's inventory already.
export class LootContainer {
  empty: boolean;
  gold: number;
  items: Item[]; // The rarest first

  constructor(data: any) {
    this.empty = data.empty;
    this.gold = data.gold || 0;
    this.items = [...(data.items || [])]
      .sort((a, b) => RARITIES.indexOf(b.rarity) - RARITIES.indexOf(a.rarity))
      .map((item: any) => new Item(item));
  }
}
