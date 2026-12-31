import {InventoryItem} from "./inventory-item";
import {isWeapon} from "./item";

export type Stat = 'attack' | 'defense';

export interface Difference { stat: Stat; by: number }

export interface Comparison {
  against: string; // What is worn in the same place
  differences: Difference[];
  removes: (Difference & {slot: string})[]; // What else comes off
}

const STATS: Stat[] = ['attack', 'defense'];

// Some things one cannot wear are marked equipped
const isWorn = (item: InventoryItem) => item.equipped && item.equipable;

export function groupItems(items: InventoryItem[]) {
  const sorted = [...items].sort((a, b) => a.name.localeCompare(b.name));
  return {
    worn: sorted.filter(isWorn),
    bag: sorted.filter(item => !isWorn(item)),
  };
}

export function wornTotals(items: InventoryItem[]): Record<Stat, number> {
  const worn = items.filter(isWorn);
  const total = (stat: Stat) => worn.reduce((sum, item) => sum + (item[stat] || 0), 0);
  return {attack: total('attack'), defense: total('defense')};
}

// "creature product"
export function typeName({type}: InventoryItem): string {
  return type?.replace(/_/g, ' ') ?? '';
}

export function statLine(item: InventoryItem): string {
  const parts: string[] = [];
  if (item.equipable) {
    if (item.attack) parts.push(`Attack ${item.attack}`);
    if (item.defense) parts.push(`Defense ${item.defense}`);
    if (isWeapon(item)) {
      if (item.weaponAbility) parts.push(item.weaponAbility);
      parts.push(item.twoHanded ? 'two-handed' : 'one-handed');
    }
  }
  return parts.length ? parts.join(' · ') : `${item.rarity ?? ''} ${typeName(item)}`.trim();
}

// Where it is worn: every kind of weapon goes in the same place
const slotOf = (item: InventoryItem) => isWeapon(item) ? 'weapon' : item.type;

// Mirrors which items the server takes off (User#equip_item)
export function compareWithWorn(item: InventoryItem, items: InventoryItem[]): Comparison | undefined {
  if (!item.equipable || item.equipped) return undefined;

  const worn = items.filter(isWorn);
  const same = worn.filter(other => slotOf(other) === slotOf(item));
  if (item.type === 'ring' && same.length < 2) return undefined; // There is room for two
  const [replaced] = same.sort((a, b) => Number(a.id) - Number(b.id)); // The server takes the oldest ring

  let others: InventoryItem[] = [];
  if (isWeapon(item) && item.twoHanded) others = worn.filter(other => other.type === 'shield');
  if (item.type === 'shield') others = worn.filter(other => other.twoHanded);

  const removes = others.flatMap(other => STATS.filter(stat => other[stat])
    .map(stat => ({slot: slotOf(other), stat, by: -other[stat]})));
  if (!replaced && !removes.length) return undefined;

  return {
    against: replaced?.name ?? '',
    differences: replaced ? STATS.map(stat => ({stat, by: item[stat] - replaced[stat]})).filter(({by}) => by) : [],
    removes,
  };
}
