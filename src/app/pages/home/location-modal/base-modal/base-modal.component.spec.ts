import {of, throwError} from "rxjs";
import {BaseModalComponent} from "./base-modal.component";

describe('BaseModalComponent storage', () => {
  const sword: any = {id: 7, name: 'Shortsword'};
  let api: jasmine.SpyObj<any>, notifications: jasmine.SpyObj<any>, component: BaseModalComponent;

  beforeEach(async () => {
    api = jasmine.createSpyObj('ApiService', ['getBase', 'createBase', 'getInventory', 'updateItem']);
    api.getBase.and.returnValue(of({inventory: {id: 'storage', items: []}}));
    api.createBase.and.returnValue(of({inventory: {id: 'storage', items: []}}));
    api.getInventory.and.returnValue(of({id: 'bag', items: [sword]}));
    api.updateItem.and.returnValue(of({}));
    notifications = jasmine.createSpyObj('NotificationService', ['presentToast']);
    spyOn(console, 'error');

    component = Object.create(BaseModalComponent.prototype);
    Object.assign(component, {api, notifications, userService: {refresh: () => {}}, refreshMap: () => {}});
    await component.loadData();
  });

  const settled = () => new Promise(resolve => setTimeout(resolve));

  it('shows what is in the bag and the storage after a move', async () => {
    api.getInventory.and.returnValue(of({id: 'bag', items: []}));
    api.getBase.and.returnValue(of({inventory: {id: 'storage', items: [sword]}}));

    component.moveItemToStorage(sword);
    await settled();

    expect(api.updateItem).toHaveBeenCalledOnceWith(7, {inventory_id: 'storage'});
    expect(component.inventory!.items).toEqual([]);
    expect(component.locationObject.inventory.items).toEqual([sword]);
    expect(component.loading).toBeFalse();
  });

  const moves: [string, () => void][] = [
    ['to storage', () => component.moveItemToStorage(sword)],
    ['from storage', () => component.pickUpItemFromStorage(sword)],
  ];
  for (const [direction, move] of moves) {
    for (const request of ['getBase', 'getInventory']) {
      it(`does not stay on loading when ${request} fails after a move ${direction}`, async () => {
        api[request].and.returnValue(throwError(() => 'Lost connection'));

        move();
        await settled();

        expect(component.loading).toBeFalse();
        expect(console.error).toHaveBeenCalled();
      });
    }
  }

  it('stays empty when it could not load at all, as there is no bag to move things to', async () => {
    api.getInventory.and.returnValue(throwError(() => 'Lost connection'));
    component.inventory = undefined;

    await component.loadData();

    expect(component.loading).toBeTrue();
  });

  it('does not build the base again after a move', async () => {
    component.createLocation = true;
    await component.loadData();
    expect(api.createBase).toHaveBeenCalledTimes(1);

    component.moveItemToStorage(sword);
    await settled();

    expect(api.createBase).toHaveBeenCalledTimes(1);
  });
});
