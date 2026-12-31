import {InventoryItem} from "./inventory-item";

describe('InventoryItem', () => {
  it("takes its type from the server's itemType", () => {
    const item = new InventoryItem({itemId: 1, name: 'Shortsword', icon: 'broadsword', itemType: 'melee_weapon', equipped: true});
    expect(item.type).toBe('melee_weapon');
  });
});
