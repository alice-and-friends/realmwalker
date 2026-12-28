import {ComponentFixture, TestBed} from '@angular/core/testing';
import {CommonModule} from '@angular/common';
import {IonicModule} from '@ionic/angular/lazy';
import {CUSTOM_ELEMENTS_SCHEMA} from '@angular/core';
import {ItemListModule} from "../../components/item-list/item-list.module";
import {ModalsModule} from "../../components/modals/modals.module";
import {TypedTextModule} from "../../components/typed-text/typed-text.module";
import {Monster} from "../../models/monster";
import {ModalService} from "../../services/modal.service";
import {UserService} from "../../services/user.service";
import {MonsterModalComponent} from "./monster-modal.component";

describe('MonsterModalComponent', () => {
  let fixture: ComponentFixture<MonsterModalComponent>;
  let modalService: jasmine.SpyObj<ModalService>;

  const snake = {
    id: 7, name: 'Snake', description: 'Slithering serpents.', level: 5, classification: 'beast',
    hp: 50, defense: 1, minDamage: 4, maxDamage: 12, immunities: ['poison'], resistances: [],
    spawnTime: null, autoSpawn: true, dropsGold: false, items: [],
    attacks: [
      {key: 'basic_attack', name: 'Attack', description: {
        text: 'Deals 4-12 damage', parts: [{text: 'Deals '}, {text: '4-12', damageType: 'bludgeoning'}, {text: ' damage'}],
      }},
      {key: 'bite_poison', name: 'Bite', description: {
        text: 'Deals 4-12 damage and poison',
        parts: [{text: 'Deals '}, {text: '4-12', damageType: 'piercing'}, {text: ' damage and '}, {text: 'poison', damageType: 'poison'}],
      }},
    ],
  };

  const element = (): HTMLElement => fixture.nativeElement;
  const texts = (selector: string) => Array.from(element().querySelectorAll(selector)).map(found => found.textContent!.replace(/\s+/g, ' ').trim());

  function show(changes: object = {}) {
    TestBed.resetTestingModule();
    modalService = jasmine.createSpyObj('ModalService', ['dismiss']);
    TestBed.configureTestingModule({
      imports: [CommonModule, IonicModule, ItemListModule, ModalsModule, TypedTextModule],
      declarations: [MonsterModalComponent],
      schemas: [CUSTOM_ELEMENTS_SCHEMA], // app-modal-header
      providers: [{provide: ModalService, useValue: modalService}, {provide: UserService, useValue: {}}],
    });
    fixture = TestBed.createComponent(MonsterModalComponent);
    fixture.componentRef.setInput('monster', new Monster({...snake, ...changes}));
    fixture.detectChanges();
  }

  it('shows the stats, and the attacks with their colors', () => {
    show();
    expect(texts('.stat')).toEqual(['50 Health', '1 Defense', '4-12 Damage']);
    expect(texts('.attack .name')).toEqual(['Attack', 'Bite']);
    expect(texts('.attack .shown')).toEqual(['Deals 4-12 damage', 'Deals 4-12 damage and poison']);
    expect(element().querySelectorAll('.attack [data-damage-type="poison"]').length).toBe(1);
  });

  it('has an icon for each stat, hidden from screen readers because the label says the same', () => {
    show();
    const icons = Array.from(element().querySelectorAll<HTMLElement & {src: string}>('.stat ion-icon'));
    expect(icons.map(icon => icon.src)).toEqual([
      '/assets/icon/damage-type/healing.svg', '/assets/icon/inventory/slot-shield.svg', '/assets/icon/inventory/slot-sword.svg',
    ]);
    expect(icons.every(icon => icon.getAttribute('aria-hidden') === 'true')).toBeTrue();
  });

  it('shows one number for damage without a range', () => {
    show({minDamage: 3, maxDamage: 3});
    expect(texts('.stat')).toContain('3 Damage');
  });

  it('leaves out the flavor text', () => {
    show();
    expect(element().textContent).not.toContain('Slithering');
    expect((element().querySelector('app-modal-header') as any).quote).toBeUndefined();
  });

  it('shows only the sections that have something in them', () => {
    show();
    expect(texts('h2')).toEqual(['Attacks', 'Immunities', 'Loot']);
    expect(texts('.protection')).toEqual(['Poison']);
    expect(texts('.no-loot')).toEqual(['Drops nothing']);

    show({immunities: [], resistances: ['bludgeoning', 'bleeding']});
    expect(texts('h2')).toEqual(['Attacks', 'Resistances', 'Loot']);
    expect(texts('.protection')).toEqual(['Bludgeoning', 'Bleeding']);
    const icons = Array.from(element().querySelectorAll<HTMLElement & {src: string}>('.protection ion-icon'));
    expect(icons.map(icon => icon.src)).toEqual(['/assets/icon/damage-type/bludgeoning.svg', '/assets/icon/condition/bleeding.svg']);
  });

  it('lists the loot', () => {
    show({items: [{name: 'Snake Skin', icon: 'snake-skin', type: 'creature_product', rarity: 'common', bonuses: []}]});
    expect(texts('app-item-list ion-label')).toEqual(['Snake Skin']);
    expect(texts('.no-loot')).toEqual([]);
  });

  it('has a line about how it spawns', () => {
    show();
    expect(texts('.spawning')).toEqual(['#7 · spawns automatically, any time · no gold']);
    show({spawnTime: 'night', dropsGold: true});
    expect(texts('.spawning')).toEqual(['#7 · spawns automatically, night only · drops gold']);
    show({autoSpawn: false});
    expect(texts('.spawning')).toEqual(["#7 · doesn't spawn automatically · no gold"]);
  });

  it('closes with the X', () => {
    show();
    element().querySelector<HTMLElement>('app-full-screen-modal app-close-button ion-button')!.click();
    expect(modalService.dismiss).toHaveBeenCalled();
  });
});
