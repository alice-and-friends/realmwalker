import {compareWithWorn, groupItems, statLine, wornTotals} from "./equipment";
import {InventoryItem} from "./inventory-item";

export function item(data: object): InventoryItem {
  return new InventoryItem({itemId: 1, icon: 'x', rarity: 'very_common', bonuses: [], attack: 0, defense: 0, ...data});
}

const sword = item({id: 1, name: 'Shortsword', itemType: 'melee_weapon', equipable: true, equipped: true, attack: 8, weaponAbility: 'STR', twoHanded: false});
const shield = item({id: 2, name: 'Demon Shield', itemType: 'shield', equipable: true, equipped: true, defense: 3});
const armor = item({id: 3, name: 'Chain Armor', itemType: 'armor', equipable: true, equipped: true, defense: 2});
const bow = item({id: 4, name: 'Bow', itemType: 'ranged_weapon', equipable: true, equipped: false, attack: 9, weaponAbility: 'DEX', twoHanded: true});
const blade = item({id: 5, name: 'Sun Blade', itemType: 'melee_weapon', equipable: true, equipped: false, attack: 14, weaponAbility: 'STR', twoHanded: false});
const tail = item({id: 6, name: 'Scorpion Tail', itemType: 'creature_product', equipable: false, equipped: false});

describe('equipment', () => {
  it('separates what is worn from what is in the bag, each by name', () => {
    const groups = groupItems([tail, blade, sword, shield, bow, armor]);
    expect(groups.worn.map(i => i.name)).toEqual(['Chain Armor', 'Demon Shield', 'Shortsword']);
    expect(groups.bag.map(i => i.name)).toEqual(['Bow', 'Scorpion Tail', 'Sun Blade']);
  });

  it('keeps a thing one cannot wear in the bag, even if the server marks it equipped', () => {
    const ink = item({id: 10, name: 'Vial of Ink', itemType: 'creature_product', equipable: false, equipped: true});
    expect(groupItems([ink, sword]).worn.map(i => i.name)).toEqual(['Shortsword']);
    expect(groupItems([ink, sword]).bag.map(i => i.name)).toEqual(['Vial of Ink']);
  });

  it('adds up what is worn', () => {
    expect(wornTotals([sword, shield, armor, blade])).toEqual({attack: 8, defense: 5});
  });

  it('describes the stats of a weapon, armor and anything else', () => {
    expect(statLine(bow)).toBe('Attack 9 · DEX · two-handed');
    expect(statLine(armor)).toBe('Defense 2');
    expect(statLine(tail)).toBe('very common creature product');
  });

  it('compares with what is worn in the same place', () => {
    expect(compareWithWorn(blade, [sword, shield])).toEqual({against: 'Shortsword', differences: [{stat: 'attack', by: 6}], removes: []});
  });

  it('says that a two-handed weapon removes the shield', () => {
    expect(compareWithWorn(bow, [sword, shield])).toEqual({
      against: 'Shortsword', differences: [{stat: 'attack', by: 1}], removes: [{slot: 'shield', stat: 'defense', by: -3}],
    });
  });

  it('says that a shield removes a two-handed weapon', () => {
    const buckler = item({id: 7, name: 'Buckler', itemType: 'shield', equipable: true, equipped: false, defense: 1});
    expect(compareWithWorn(buckler, [item({id: 4, name: 'Bow', itemType: 'ranged_weapon', equipable: true, equipped: true, attack: 9, twoHanded: true})])?.removes).toEqual([{slot: 'weapon', stat: 'attack', by: -9}]);
  });

  it('compares a melee and a ranged weapon, which take the same place', () => {
    const wornBow = item({...bow, itemType: 'ranged_weapon', twoHanded: false, equipped: true});
    expect(compareWithWorn(blade, [wornBow])?.against).toBe('Bow');
    expect(compareWithWorn({...wornBow, equipped: false}, [sword])?.against).toBe('Shortsword');
  });

  it('compares nothing for a worn item, a thing one cannot wear, or a free place', () => {
    expect(compareWithWorn(sword, [sword])).toBeUndefined();
    expect(compareWithWorn(tail, [sword])).toBeUndefined();
    expect(compareWithWorn(blade, [shield])).toBeUndefined();
    const ring = item({id: 8, name: 'Silver Ring', itemType: 'ring', equipable: true, equipped: false});
    expect(compareWithWorn(ring, [item({id: 9, name: 'Silver Ring', itemType: 'ring', equipable: true, equipped: true})])).toBeUndefined(); // There is room for two
  });

  it('counts and compares nothing that cannot be worn', () => {
    const junk = item({id: 11, name: 'Junk', itemType: 'shield', equipable: false, equipped: true, attack: 2, defense: 2});
    expect(wornTotals([junk, sword])).toEqual({attack: 8, defense: 0});
    expect(compareWithWorn(bow, [junk, sword])?.removes).toEqual([]);
  });

  it('compares a third ring with the one the server takes off, the oldest in the inventory', () => {
    const ring = (id: number, name: string, defense: number, equipped = true) =>
      item({id, name, defense, equipped, itemType: 'ring', equipable: true});
    const compared = compareWithWorn(ring(9, 'New Ring', 5, false), [ring(8, 'Alpha Ring', 2), ring(3, 'Zeta Ring', 1)]);
    expect(compared?.against).toBe('Zeta Ring');
  });
});
