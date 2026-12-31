import {CommonModule} from "@angular/common";
import {NO_ERRORS_SCHEMA} from "@angular/core";
import {TestBed} from "@angular/core/testing";
import {IonicModule} from "@ionic/angular/lazy";
import {EMPTY, of, Subject, throwError} from 'rxjs';
import {ButtonModule} from "../../../components/button/button.module";
import {ItemListModule} from "../../../components/item-list/item-list.module";
import {ApiService} from "../../../services/api.service";
import {ModalService} from "../../../services/modal.service";
import {NotificationService} from "../../../services/notification.service";
import {UserService} from "../../../services/user.service";
import {CharacterModalComponent} from "./character-modal.component";

describe('CharacterModalComponent', () => {
  it('refreshes the user when it opens, and shows the live one', () => {
    const userService: any = {activeUser: {name: 'before'}, refresh: jasmine.createSpy('refresh')};
    const component = new CharacterModalComponent({} as any, {} as any, {getInventory: () => EMPTY} as any, userService, {} as any);
    component.ngOnInit();
    expect(userService.refresh).toHaveBeenCalledOnceWith({joinInFlight: true});

    userService.activeUser = {name: 'after'};
    expect(component.user?.name).toBe('after');
  });

  it('groups the inventory and follows the inspected item through a new inventory', () => {
    const component = new CharacterModalComponent({} as any, {} as any, {} as any, {} as any, {} as any);
    const sword = {id: 1, name: 'Shortsword', type: 'melee_weapon', equipable: true, equipped: true, attack: 8, defense: 0};
    const tail = {id: 2, name: 'Scorpion Tail', type: 'creature_product', equipable: false, equipped: false};
    component.setInventory({id: '1', gold: 5, items: [sword, tail] as any});
    expect(component.groups.worn.map(i => i.name)).toEqual(['Shortsword']);
    expect(component.totals).toEqual({attack: 8, defense: 0});

    component.inspect(sword as any);
    component.setInventory({id: '1', gold: 5, items: [{...sword, equipped: false}] as any});
    expect(component.inspected?.equipped).toBeFalse();
    component.setInventory({id: '1', gold: 5, items: []});
    expect(component.inspected).toBeUndefined();
  });

  it('shows on its button that an item is worn, and takes it off with it', () => {
    const sword = {id: 1, name: 'Shortsword', icon: 'x', type: 'melee_weapon', equipable: true, equipped: true, attack: 8, defense: 0};
    const userService = {activeUser: {name: 'Player', preferences: {}, xpLevelReport: {level: 1, xp: 0, nextLevelProgress: 0, toNextLevel: 1}}, refresh: () => {}};
    TestBed.configureTestingModule({
      imports: [CommonModule, IonicModule, ButtonModule, ItemListModule], // Not forRoot: it makes the tags real elements in every later test
      declarations: [CharacterModalComponent],
      providers: [{provide: UserService, useValue: userService}, {provide: ModalService, useValue: {}}, {provide: NotificationService, useValue: {}},
        {provide: ApiService, useValue: {getInventory: () => of({id: '1', gold: 0, items: [sword, {...sword, id: 2, name: 'Bow', equipped: false}]})}}],
      schemas: [NO_ERRORS_SCHEMA],
    });
    const fixture = TestBed.createComponent(CharacterModalComponent);
    const toggle = spyOn(fixture.componentInstance, 'toggleEquipped');
    const inspect = spyOn(fixture.componentInstance, 'inspect');
    fixture.detectChanges();

    const buttons = [...fixture.nativeElement.querySelectorAll('ion-row app-button.compact ion-button')] as any[];
    expect(buttons.map(button => [button.textContent.trim(), button.fill])).toEqual([['✔ Equipped', 'solid'], ['Equip', 'outline']]);
    expect(fixture.nativeElement.querySelector('ion-toolbar app-button.icon ion-button').getAttribute('aria-label')).toBe('Close');
    buttons[0].click();
    expect(toggle).toHaveBeenCalledOnceWith(sword as any);
    expect(inspect).not.toHaveBeenCalled();
  });

  it('filters the bag by type, and shows all again when the last of that type leaves it', () => {
    const component = new CharacterModalComponent({} as any, {} as any, {} as any, {} as any, {} as any);
    const bow = {id: 1, name: 'Bow', type: 'ranged_weapon', equipable: true, equipped: false};
    const tail = {id: 2, name: 'Scorpion Tail', type: 'creature_product', equipable: false, equipped: false};
    const helmet = {id: 3, name: 'Helmet', type: 'helmet', equipable: true, equipped: true};
    component.setInventory({id: '1', gold: 0, items: [bow, tail, helmet] as any});
    expect(component.bagTypes).toEqual(['creature_product', 'ranged_weapon']);
    expect(component.shownBag.map(i => i.name)).toEqual(['Bow', 'Scorpion Tail']);

    component.filter = 'ranged_weapon';
    expect(component.shownBag.map(i => i.name)).toEqual(['Bow']);
    expect(component.groups.worn.map(i => i.name)).toEqual(['Helmet']);

    component.setInventory({id: '1', gold: 0, items: [tail, helmet] as any});
    expect(component.shownBag.map(i => i.name)).toEqual(['Scorpion Tail']);
  });

  it('hands over the same lists until the inventory changes', () => {
    const component = new CharacterModalComponent({} as any, {} as any, {} as any, {} as any, {} as any);
    component.setInventory({id: '1', gold: 0, items: [{id: 1, name: 'Bow', type: 'ranged_weapon', equipable: true, equipped: true}] as any});
    expect(component.groups).toBe(component.groups);
    expect(component.totals).toBe(component.totals);
    expect(component.bagTypes).toBe(component.bagTypes);
    expect(component.shownBag).toBe(component.shownBag);
  });

  it('has the compendium icons on the attack and defense totals', () => {
    const userService = {activeUser: {name: 'Player', preferences: {}, xpLevelReport: {level: 1, xp: 0, nextLevelProgress: 0, toNextLevel: 1}}, refresh: () => {}};
    const sword = {id: 1, name: 'Shortsword', icon: 'x', type: 'melee_weapon', equipable: true, equipped: true, attack: 8, defense: 0};
    TestBed.configureTestingModule({
      imports: [CommonModule, IonicModule, ItemListModule],
      declarations: [CharacterModalComponent],
      providers: [{provide: UserService, useValue: userService}, {provide: ModalService, useValue: {}}, {provide: NotificationService, useValue: {}},
        {provide: ApiService, useValue: {getInventory: () => of({id: '1', gold: 0, items: [sword]})}}],
      schemas: [NO_ERRORS_SCHEMA],
    });
    const fixture = TestBed.createComponent(CharacterModalComponent);
    fixture.detectChanges();
    const icons = [...fixture.nativeElement.querySelectorAll('.totals ion-icon')] as any[];
    expect(icons.map(icon => icon.src)).toEqual(['/assets/icon/inventory/slot-sword.svg', '/assets/icon/inventory/slot-shield.svg']);
  });

  describe('equipping', () => {
    const worn = {id: 1, name: 'Broken Amulet', type: 'amulet', equipable: true, equipped: true};
    const loose = {id: 2, name: 'Amulet of Life', type: 'amulet', equipable: true, equipped: false};
    const inventory = (items: object[]) => ({id: '1', gold: 0, items});

    function equip(answer: object) {
      const api = jasmine.createSpyObj('ApiService', ['setEquipped']);
      api.setEquipped.and.returnValue(of(answer));
      const component = new CharacterModalComponent({} as any, {} as any, api, {} as any, {} as any);
      component.setInventory(inventory([{...worn}, {...loose}]) as any);
      const confirm = spyOn(component, 'confirmEquipmentChange').and.resolveTo();
      component.toggleEquipped(component.groups.bag[0]);
      return {component, api, confirm};
    }

    const names = (component: CharacterModalComponent) => component.groups.worn.map(i => i.name);

    it('moves nothing while asking about what comes off, nor after Cancel', () => {
      const {component, confirm} = equip({equipped: false, unequipItems: [worn], inventory: inventory([worn, loose])});
      expect(names(component)).toEqual(['Broken Amulet']);
      expect(component.groups.bag.map(i => i.equipped)).toEqual([false]);

      confirm.calls.mostRecent().args[2]();
      expect(names(component)).toEqual(['Broken Amulet']);
    });

    it('shows the new inventory after Okay', () => {
      const {component, api, confirm} = equip({equipped: false, unequipItems: [worn], inventory: inventory([worn, loose])});
      api.setEquipped.and.returnValue(of({inventory: inventory([{...worn, equipped: false}, {...loose, equipped: true}])}));
      confirm.calls.mostRecent().args[1]();
      expect(api.setEquipped).toHaveBeenCalledWith(2, true, true);
      expect(names(component)).toEqual(['Amulet of Life']);
    });

    it("shows the server's inventory when nothing has to come off", () => {
      const {component, confirm} = equip({equipped: true, unequipItems: [], inventory: inventory([worn, {...loose, equipped: true}])});
      expect(confirm).not.toHaveBeenCalled();
      expect(names(component)).toEqual(['Amulet of Life', 'Broken Amulet']);
    });
  });

  describe('stacks', () => {
    const stack = (id: number, quantity: number, itemId = 4) =>
      ({id, itemId, quantity, name: 'Small Emerald', type: 'valuable', equipable: false, equipped: false, stackable: true});
    const inventory = (...items: object[]) => ({id: '1', gold: 0, items}) as any;

    function open(...items: object[]) {
      const api = jasmine.createSpyObj('ApiService', ['splitStack', 'combineStacks']);
      const component = new CharacterModalComponent({} as any, {} as any, api, {} as any, {} as any);
      component.setInventory(inventory(...items));
      return {component, api};
    }

    it('splits the chosen stack and closes the question', () => {
      const {component, api} = open(stack(1, 5));
      api.splitStack.and.returnValue(of(inventory(stack(1, 3), stack(2, 2))));

      component.inspect(component.groups.bag[0]);
      component.askSplit(component.groups.bag[0]);
      expect(component.inspected).toBeUndefined();
      expect(component.splitting?.id).toBe(1 as any);
      component.split(2);

      expect(api.splitStack).toHaveBeenCalledWith(1, 2);
      expect(component.splitting).toBeUndefined();
      expect(component.shownBag.map(item => item.quantity)).toEqual([3, 2]);
    });

    it('offers the other stacks of the same thing, and combines with the chosen one', () => {
      const {component, api} = open(stack(1, 2), stack(2, 3), stack(3, 1, 9));
      component.inspect(component.groups.bag[0]);
      expect(component.otherStacks.map(item => item.id)).toEqual([2 as any]);
      const before = component.otherStacks;
      expect(component.otherStacks).toBe(before); // Kept, so that checking for changes settles

      api.combineStacks.and.returnValue(of(inventory(stack(1, 5), stack(3, 1, 9))));
      component.combine(component.otherStacks[0]);

      expect(api.combineStacks).toHaveBeenCalledWith(1, 2);
      expect(component.inspected?.quantity).toBe(5);
      expect(component.otherStacks).toEqual([]);
    });

    it('says so and reloads the bag when the server refuses a split or combine', () => {
      const api = jasmine.createSpyObj('ApiService', ['splitStack', 'combineStacks', 'getInventory']);
      const notifications = jasmine.createSpyObj('NotificationService', ['presentToast']);
      const component = new CharacterModalComponent({} as any, {} as any, api, {} as any, notifications);
      component.setInventory(inventory(stack(1, 5), stack(2, 2)));
      api.getInventory.and.returnValue(of(inventory(stack(1, 4))));
      api.splitStack.and.returnValue(throwError(() => ({status: 422})));
      api.combineStacks.and.returnValue(throwError(() => ({status: 404})));
      spyOn(console, 'error');

      component.askSplit(component.groups.bag[0]);
      component.split(2);
      expect(notifications.presentToast).toHaveBeenCalledWith("That didn't work. Your bag has been reloaded.");
      expect(component.shownBag.map(item => item.quantity)).toEqual([4]);

      component.setInventory(inventory(stack(1, 5), stack(2, 2)));
      component.inspect(component.groups.bag[0]);
      component.combine(component.otherStacks[0]);
      expect(api.getInventory).toHaveBeenCalledTimes(2);
      expect(component.changing).toBeFalse();

      const reload = new Subject<any>();
      api.getInventory.and.returnValue(reload);
      component.inspect(component.groups.bag[0]);
      component.askSplit(component.groups.bag[0]);
      component.split(1);
      expect(component.changing).toBeTrue(); // Until the reload is in
      reload.next(inventory(stack(1, 4)));
      reload.complete();
      expect(component.changing).toBeFalse();
    });

    it('leaves a death to the death screen', () => {
      const api = jasmine.createSpyObj('ApiService', ['combineStacks', 'getInventory']);
      const notifications = jasmine.createSpyObj('NotificationService', ['presentToast']);
      const component = new CharacterModalComponent({} as any, {} as any, api, {} as any, notifications);
      component.setInventory(inventory(stack(1, 5), stack(2, 2)));
      api.combineStacks.and.returnValue(throwError(() => ({status: 409, error: {error: 'player_dead'}})));
      spyOn(console, 'error');

      component.inspect(component.groups.bag[0]);
      component.combine(component.otherStacks[0]);

      expect(api.getInventory).not.toHaveBeenCalled();
      expect(notifications.presentToast).not.toHaveBeenCalled();
      expect(component.changing).toBeFalse();
    });

    it('does not claim a reload that failed', () => {
      const api = jasmine.createSpyObj('ApiService', ['combineStacks', 'getInventory']);
      const notifications = jasmine.createSpyObj('NotificationService', ['presentToast']);
      const component = new CharacterModalComponent({} as any, {} as any, api, {} as any, notifications);
      component.setInventory(inventory(stack(1, 5), stack(2, 2)));
      api.combineStacks.and.returnValue(throwError(() => ({status: 0})));
      api.getInventory.and.returnValue(throwError(() => ({status: 0})));
      spyOn(console, 'error');

      component.inspect(component.groups.bag[0]);
      component.combine(component.otherStacks[0]);

      expect(notifications.presentToast.calls.allArgs()).toEqual([["That didn't work, and your bag could not be reloaded."]]);
      expect(component.changing).toBeFalse();
    });

    it('offers no combining that the server would refuse', () => {
      const marked = (id: number) => ({...stack(id, 2), equipped: true});
      const {component} = open(stack(1, 2), marked(2));
      component.inspect(component.inventoryItems![0]);
      expect(component.otherStacks).toEqual([]);
      component.inspect(component.inventoryItems![1]);
      expect(component.otherStacks).toEqual([]);
    });

    it('equips nothing while a stack is changing', () => {
      const {component, api} = open(stack(1, 2), stack(2, 3));
      api.setEquipped = jasmine.createSpy().and.returnValue(new Subject());
      api.combineStacks.and.returnValue(new Subject());
      component.inspect(component.groups.bag[0]);
      component.combine(component.otherStacks[0]);
      component.toggleEquipped(component.groups.bag[0]);
      expect(api.setEquipped).not.toHaveBeenCalled();
      component.askSplit(component.groups.bag[0]);
      expect(component.splitting).toBeUndefined();
    });

    it('makes one change at a time, and carries on after a failed one', () => {
      const {component, api} = open(stack(1, 2), stack(2, 3), stack(3, 1));
      const answer = new Subject<any>();
      api.combineStacks.and.returnValue(answer);
      component.inspect(component.groups.bag[0]);

      component.combine(component.otherStacks[0]);
      component.combine(component.otherStacks[1]);
      expect(api.combineStacks).toHaveBeenCalledTimes(1);

      spyOn(console, 'error');
      answer.error('no');
      api.combineStacks.and.returnValue(of(inventory(stack(1, 6))));
      component.combine(component.otherStacks[1]);
      expect(api.combineStacks).toHaveBeenCalledTimes(2);
    });
  });
});
