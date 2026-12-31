import {ComponentFixture, TestBed} from '@angular/core/testing';
import {LootContainer} from "../../models/loot-container";
import {UserService} from "../../services/user.service";
import {ItemListComponent} from "./item-list.component";
import {ItemListModule} from "./item-list.module";

describe('ItemListComponent', () => {
  let fixture: ComponentFixture<ItemListComponent>;

  function rows(loot: object): string[] {
    const {gold, items} = new LootContainer(loot);
    TestBed.configureTestingModule({imports: [ItemListModule], providers: [{provide: UserService, useValue: {}}]});
    fixture = TestBed.createComponent(ItemListComponent);
    fixture.componentRef.setInput('items', items);
    fixture.componentRef.setInput('gold', gold);
    fixture.detectChanges();
    return [...fixture.nativeElement.querySelectorAll('ion-row')].map(row => row.textContent.replace(/\s+/g, ' ').trim());
  }

  const tail = {name: 'Scorpion Tail', icon: 'scorpion-tail', type: 'creature_product', rarity: 'very_common', bonuses: []};
  const sword = {name: 'Shortsword', icon: 'shortsword', type: 'melee_weapon', rarity: 'rare', twoHanded: false, bonuses: ['+5% xp']};

  it('shows the gold, then the rarest first', () => {
    expect(rows({empty: false, gold: 1_240, items: [tail, sword, tail]})).toEqual([
      '1,240 gold coinsAdded to your gold',
      'Shortsword rare melee weapon, one-handed+5% xp',
      'Scorpion Tail very common creature product',
      'Scorpion Tail very common creature product',
    ]);
    expect(fixture.nativeElement.querySelector('app-item-icon ion-icon').src).toBe('/assets/icon/item/shortsword.svg');
  });

  it('has no row for gold without any', () => {
    expect(rows({empty: false, gold: 0, items: [tail]}).length).toBe(1);
    TestBed.resetTestingModule();
    expect(rows({empty: false, gold: 1})).toEqual(['1 gold coinAdded to your gold']);
  });
});
