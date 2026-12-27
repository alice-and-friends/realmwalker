import {EMPTY} from "rxjs";
import {CharacterModalComponent} from "./character-modal.component";

describe('CharacterModalComponent', () => {
  it('refreshes the user when it opens, and shows the live one', () => {
    const userService: any = {activeUser: {name: 'before'}, refresh: jasmine.createSpy('refresh')};
    const component = new CharacterModalComponent({} as any, {} as any, {getInventory: () => EMPTY} as any, userService);
    component.ngOnInit();
    expect(userService.refresh).toHaveBeenCalledOnceWith({joinInFlight: true});

    userService.activeUser = {name: 'after'};
    expect(component.user?.name).toBe('after');
  });

  it('groups the inventory and follows the inspected item through a new inventory', () => {
    const component = new CharacterModalComponent({} as any, {} as any, {} as any, {} as any);
    const sword = {id: 1, name: 'Shortsword', type: 'weapon', equipable: true, equipped: true, attack: 8, defense: 0};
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
});
