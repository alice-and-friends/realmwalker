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
});
