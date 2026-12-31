import {InventoryItem} from '../../models/inventory-item';
import {Item} from '../../models/item';

// Local sample data for component stories. These do not come from the game API.
export const sword = new Item({
  id: 'sword', name: 'Shortsword', icon: 'gladius', type: 'melee_weapon', rarity: 'common',
  equipable: true, twoHanded: false, attack: 8, defense: 0, bonuses: [], value: 120,
});

export const sunBlade = new InventoryItem({
  id: 'blade-1', itemId: 'sun-blade', itemType: 'melee_weapon', name: 'Sun Blade', icon: 'sun-blade',
  rarity: 'legendary', equipable: true, equipped: false, stackable: false, quantity: 1,
  twoHanded: false, attack: 14, defense: 0, weaponAbility: 'STR',
  bonuses: ['+1 attack against undead', 'Immune to poison'], value: 120_000,
});

export const wornSword = new InventoryItem({
  id: 'sword-1', itemId: 'shortsword', itemType: 'melee_weapon', name: 'Shortsword', icon: 'gladius',
  rarity: 'common', equipable: true, equipped: true, stackable: false, quantity: 1,
  twoHanded: false, attack: 8, defense: 0, bonuses: [], value: 120,
});

export const emeralds = new InventoryItem({
  id: 'emeralds-1', itemId: 'small-emerald', itemType: 'valuable', name: 'Small Emerald', icon: 'topaz',
  rarity: 'rare', equipable: false, equipped: false, stackable: true, quantity: 7,
  attack: 0, defense: 0, bonuses: [], value: 400,
});

export const otherEmeralds = new InventoryItem({...emeralds, id: 'emeralds-2', itemType: emeralds.type, quantity: 3, icon: 'topaz'});

export const scorpionTail = new Item({
  id: 'tail', name: 'Scorpion Tail', icon: 'scorpion-tail', type: 'creature_product',
  rarity: 'very_common', equipable: false, attack: 0, defense: 0, bonuses: [], value: 15,
});
