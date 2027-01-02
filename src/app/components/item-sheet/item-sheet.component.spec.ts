import {TestBed} from '@angular/core/testing';
import {InventoryItem} from "../../models/inventory-item";
import {UserService} from "../../services/user.service";
import {ItemListModule} from "../item-list/item-list.module";
import {ItemSheetComponent} from "./item-sheet.component";

describe('ItemSheetComponent', () => {
  const item = (data: object) => new InventoryItem({itemId: 1, icon: 'x', rarity: 'legendary', bonuses: [], attack: 0, defense: 0, ...data});
  const worn = item({id: 1, name: 'Shortsword', itemType: 'melee_weapon', equipable: true, equipped: true, attack: 8});

  function show(shown: InventoryItem, wearing: InventoryItem[] = [worn], stacks: InventoryItem[] = []) {
    TestBed.configureTestingModule({imports: [ItemListModule], providers: [{provide: UserService, useValue: {}}]});
    const fixture = TestBed.createComponent(ItemSheetComponent);
    fixture.componentRef.setInput('item', shown);
    fixture.componentRef.setInput('worn', wearing);
    fixture.componentRef.setInput('otherStacks', stacks);
    fixture.detectChanges();
    return {fixture, text: fixture.nativeElement.textContent.replace(/\s+/g, ' ') as string};
  }

  it('shows everything about a weapon', () => {
    const blade = item({id: 2, name: 'Sun Blade', itemType: 'melee_weapon', equipable: true, equipped: false, attack: 14, weaponAbility: 'STR',
      value: 120_000, bonuses: ['+1 attack against undeads', 'immune to poison']});
    const {fixture, text} = show(blade);

    for (const part of ['Sun Blade', 'legendary melee weapon', 'one-handed', '14Attack', '0Defense', 'STRUses', '+1 attack against undeads',
      'immune to poison', 'Compared with your Shortsword: attack +6', 'Value: 120,000 gold', 'Equip']) {
      expect(text).toContain(part);
    }
    let toggled: InventoryItem | undefined;
    fixture.componentInstance.toggleEquipped.subscribe((chosen: InventoryItem) => toggled = chosen);
    fixture.nativeElement.querySelector('.item-sheet ion-button').click();
    expect(toggled).toBe(blade);
  });

  it('offers to take off what is worn', () => {
    expect(show(worn).text).toContain('Unequip');
  });

  it('makes Equip its main button, and nothing else', () => {
    const looks = (fixture: any) => [...fixture.nativeElement.querySelectorAll('.item-sheet app-button ion-button')].map((button: any) => [button.textContent.trim(), button.fill]);
    const blade = item({id: 9, quantity: 2, name: 'Sun Blade', itemType: 'melee_weapon', equipable: true});
    expect(looks(show(blade, [], [worn]).fixture)).toEqual([['Equip', 'solid'], ['Combine with stack of 1', 'outline'], ['Split stack', 'outline']]);
    TestBed.resetTestingModule();
    expect(looks(show(worn).fixture)).toEqual([['Unequip', 'outline']]);
  });

  it('has no stats or button for a thing one cannot wear', () => {
    const {fixture, text} = show(item({id: 3, name: 'Scorpion Tail', itemType: 'creature_product', equipable: false}));
    expect(text).not.toContain('Attack');
    expect(fixture.nativeElement.querySelector('.item-sheet ion-button')).toBeNull();
  });

  it('says what a shield removes when no shield is worn', () => {
    const bow = item({id: 4, name: 'Bow', itemType: 'ranged_weapon', equipable: true, equipped: true, attack: 9, twoHanded: true});
    const {text} = show(item({id: 5, name: 'Buckler', itemType: 'shield', equipable: true, equipped: false, defense: 1}), [bow]);
    expect(text).toContain('Removes weapon: attack −9');
  });

  // New elements on every check made Ionic schedule another check, and the page froze
  it('keeps the same elements from one check to the next', () => {
    const blade = item({id: 2, name: 'Sun Blade', itemType: 'melee_weapon', equipable: true, equipped: false, attack: 14});
    const {fixture} = show(blade);
    const difference = () => fixture.nativeElement.querySelector('p ion-text');
    const before = difference();
    fixture.componentRef.setInput('worn', [worn]); // An equal list, as the parent may hand over
    fixture.detectChanges();
    expect(difference()).toBe(before);
  });

  // Outside the part that scrolls, so that it stays in the corner
  it('has an X that asks to close it', () => {
    const {fixture} = show(worn);
    let closed = 0;
    fixture.componentInstance.closed.subscribe(() => closed++);
    const button = fixture.nativeElement.querySelector('app-close-button ion-button');
    expect(button).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.item-sheet app-close-button')).toBeNull();
    button.click();
    expect(closed).toBe(1);
  });

  it('shows 0 for a stat the server leaves empty', () => {
    const helmet = item({id: 6, name: 'Crusader Helmet', itemType: 'helmet', equipable: true, equipped: false, attack: null, defense: 5});
    expect(show(helmet).text).toContain('0Attack');
  });

  it('has the compendium icons on attack and defense', () => {
    const {fixture} = show(worn);
    const icons = [...fixture.nativeElement.querySelectorAll('.stats ion-icon')] as any[];
    expect(icons.map(icon => icon.src)).toEqual(['/assets/icon/inventory/slot-sword.svg', '/assets/icon/inventory/slot-shield.svg']);
    expect(icons.every(icon => icon.getAttribute('aria-hidden') === 'true')).toBeTrue();
  });

  describe('a stack', () => {
    const emeralds = (id: number, quantity: number) =>
      item({id, quantity, name: 'Small Emerald', itemType: 'valuable', equipable: false, stackable: true});
    const buttons = (element: HTMLElement) => [...element.querySelectorAll('.item-sheet ion-button')] as HTMLElement[];
    const labels = (element: HTMLElement) => buttons(element).map(button => button.textContent!.trim());

    it('can be split, and combined with another stack of the same', () => {
      const other = emeralds(8, 3);
      const {fixture} = show(emeralds(7, 2), [], [other]);
      expect(labels(fixture.nativeElement)).toEqual(['Combine with stack of 3', 'Split stack']);

      let combined: InventoryItem | undefined, split: InventoryItem | undefined;
      fixture.componentInstance.combine.subscribe((chosen: InventoryItem) => combined = chosen);
      fixture.componentInstance.split.subscribe((chosen: InventoryItem) => split = chosen);
      buttons(fixture.nativeElement).forEach(button => button.click());
      expect(combined).toBe(other);
      expect(split?.id).toBe(7 as any);
    });

    it('of one cannot be split', () => {
      expect(labels(show(emeralds(7, 1), []).fixture.nativeElement)).toEqual([]);
    });
  });

  // Ionic then scrolls the list on a downward swipe, and doesn't drag the sheet away
  it('tells Ionic that it scrolls', () => {
    expect(show(worn).fixture.nativeElement.querySelector('.item-sheet').classList).toContain('ion-content-scroll-host');
  });

  it('disables every action while a change is on its way', () => {
    const {fixture} = show(item({id: 9, quantity: 2, name: 'Sun Blade', itemType: 'melee_weapon', equipable: true}), [], [worn]);
    fixture.componentRef.setInput('busy', true);
    fixture.detectChanges();
    const buttons = [...fixture.nativeElement.querySelectorAll('.item-sheet ion-button')] as any[];
    expect(buttons.map(button => button.disabled)).toEqual([true, true, true]);
  });

  it('says what it is doing on the button that was pressed', () => {
    const {fixture} = show(item({id: 9, quantity: 2, name: 'Sun Blade', itemType: 'melee_weapon', equipable: true}), [], [worn]);
    const buttons = [...fixture.nativeElement.querySelectorAll('.item-sheet app-button')] as HTMLElement[];
    const labels = () => buttons.map(button => button.textContent!.trim());
    [[0, 'Equipping'], [1, 'Combining'], [2, 'Splitting']].forEach(([index, label]) => {
      const before = labels();
      buttons[index as number].click();
      fixture.componentRef.setInput('busy', true);
      fixture.detectChanges();
      expect(labels()).toEqual(before.map((text, at) => at === index ? label as string : text));
      fixture.componentRef.setInput('busy', false);
      fixture.detectChanges();
      expect(labels()).toEqual(before);
    });
  });
});
