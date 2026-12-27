import {of, Subject, throwError} from "rxjs";
import {NO_ERRORS_SCHEMA} from "@angular/core";
import {TestBed} from "@angular/core/testing";
import {CommonModule} from "@angular/common";
import {FormsModule} from "@angular/forms";
import {IonicModule} from "@ionic/angular/lazy";
import {UserService} from "../../../../services/user.service";
import {AnalyticsService} from "../../../../services/analytics.service";
import {ModalService} from "../../../../services/modal.service";
import {ApiService} from "../../../../services/api.service";
import {NotificationService} from "../../../../services/notification.service";
import {Router} from "@angular/router";
import {ButtonModule} from "../../../../components/button/button.module";
import {ItemListModule} from "../../../../components/item-list/item-list.module";
import {NpcModalComponent} from "./npc-modal.component";

describe('NpcModalComponent selling', () => {
  const emeralds = (id: number, quantity: number) => ({id, quantity, name: 'Small Emerald', stackable: true, equipped: false});
  const spear = (id: number) => ({id, quantity: 1, name: 'Spear', stackable: false, equipped: false});
  const offer = (id: number, name: string, buyOffer: number) => ({id, name, buyOffer, sellOffer: 99});

  function trade(items: object[]) {
    const api = jasmine.createSpyObj('ApiService', ['sellItem']);
    const notifications = jasmine.createSpyObj('NotificationService', ['presentToast']);
    const component = Object.create(NpcModalComponent.prototype) as NpcModalComponent;
    Object.assign(component, {
      api, notifications, sellRows: [], inventory: {gold: 0, items},
      locationObject: {id: 'npc', buyOffers: [offer(1, 'Small Emerald', 50), offer(2, 'Spear', 12), offer(3, 'Dagger', 6)], sellOffers: []},
    });
    component.setOfferInventoryCount();
    return {component, api, notifications};
  }

  it('lists each stack on its own, and things that do not stack together', () => {
    const {component} = trade([emeralds(1, 3), emeralds(2, 2), spear(3), spear(4)]);
    expect(component.sellRows.map(row => [row.offer.name, row.stack?.id, row.held, row.amount]))
      .toEqual([['Small Emerald', 1, 3, 1], ['Small Emerald', 2, 2, 1], ['Spear', undefined, 2, 1]] as any);
  });

  it('picks no fewer than one and no more than the stack holds', () => {
    const {component} = trade([emeralds(1, 3)]);
    const [row] = component.sellRows;
    component.step(row, -1);
    expect(row.amount).toBe(1);
    [1, 1, 1].forEach(by => component.step(row, by));
    expect(row.amount).toBe(3);
  });

  it('sells the picked number from that stack', () => {
    const {component, api, notifications} = trade([emeralds(1, 3)]);
    api.sellItem.and.returnValue(of({inventory: {gold: 100, items: [emeralds(1, 1)]}}));
    component.step(component.sellRows[0], 1);

    component.sell(component.sellRows[0]);

    expect(api.sellItem).toHaveBeenCalledWith({npcId: 'npc', tradeOfferId: 1, quantity: 2, inventoryItemId: 1});
    expect(notifications.presentToast).toHaveBeenCalledWith('Sold 2x Small Emerald for 100 gold.');
    expect(component.sellRows.map(row => row.held)).toEqual([1]);
  });

  it('keeps what was picked on other stacks after a sale', () => {
    const {component, api} = trade([emeralds(1, 3), emeralds(2, 4)]);
    component.step(component.sellRows[0], 1);
    component.step(component.sellRows[1], 3);
    api.sellItem.and.returnValue(of({inventory: {gold: 100, items: [emeralds(1, 1), emeralds(2, 4)]}}));

    component.sell(component.sellRows[0]);

    expect(component.sellRows.map(row => row.amount)).toEqual([1, 4]);
  });

  it('says so and reloads what is for sale when a sale is refused', () => {
    const {component, api, notifications} = trade([emeralds(1, 3)]);
    api.sellItem.and.returnValue(throwError(() => ({status: 422})));
    api.getInventory = jasmine.createSpy().and.returnValue(of({gold: 0, items: [emeralds(1, 1)]}));
    spyOn(console, 'error');
    component.step(component.sellRows[0], 2);

    component.sell(component.sellRows[0]);

    expect(component.sellRows.map(row => [row.held, row.amount])).toEqual([[1, 1]]);
    expect(notifications.presentToast.calls.allArgs()).toEqual([["That didn't work. Your bag has been reloaded."]]);
    expect(component.trading).toBeFalse();
  });

  it('does not call a sale failed when only the answer is missing', () => {
    const {component, api, notifications} = trade([emeralds(1, 5)]);
    api.sellItem.and.returnValue(throwError(() => ({status: 0})));
    api.getInventory = jasmine.createSpy().and.returnValue(of({gold: 100, items: [emeralds(1, 3)]}));
    spyOn(console, 'error');
    component.step(component.sellRows[0], 1);

    component.sell(component.sellRows[0]);

    expect(component.sellRows.map(row => row.amount)).toEqual([1]); // Not ready to sell the same again
    expect(notifications.presentToast)
      .toHaveBeenCalledWith('No answer from the server. Your bag has been reloaded: check it before trying again.');
  });

  it('leaves a death to the death screen', () => {
    const {component, api, notifications} = trade([emeralds(1, 3)]);
    api.sellItem.and.returnValue(throwError(() => ({status: 409, error: {error: 'player_dead'}})));
    api.getInventory = jasmine.createSpy();
    spyOn(console, 'error');

    component.sell(component.sellRows[0]);

    expect(api.getInventory).not.toHaveBeenCalled();
    expect(notifications.presentToast).not.toHaveBeenCalled();
    expect(component.trading).toBeFalse();
  });

  it('sells nothing more until the last sale is answered', () => {
    const {component, api} = trade([emeralds(1, 3)]);
    const answer = new Subject<object>();
    api.sellItem.and.returnValue(answer);

    component.sell(component.sellRows[0]);
    component.sell(component.sellRows[0]);
    expect(api.sellItem).toHaveBeenCalledTimes(1);
    expect(component.trading).toBeTrue();
    api.buyItem = jasmine.createSpy();
    component.buyOne(offer(1, 'Small Emerald', 50) as any);
    expect(api.buyItem).not.toHaveBeenCalled();

    answer.next({inventory: {gold: 50, items: [emeralds(1, 2)]}});
    answer.complete();
    expect(component.trading).toBeFalse();
  });

  // Rendering it also catches what only the template compiler sees
  it('draws a stepper for a stack on the sell tab', () => {
    const {component, api} = trade([emeralds(1, 3)]);
    api.sellItem.and.returnValue(of({inventory: component.inventory}));
    TestBed.configureTestingModule({
      imports: [CommonModule, FormsModule, IonicModule, ButtonModule, ItemListModule],
      declarations: [NpcModalComponent],
      providers: [UserService, AnalyticsService, ModalService, ApiService, NotificationService, Router]
        .map(provide => ({provide, useValue: {}})),
      schemas: [NO_ERRORS_SCHEMA],
    });
    TestBed.overrideComponent(NpcModalComponent, {set: {providers: []}});
    const template = TestBed.createComponent(NpcModalComponent);
    Object.assign(template.componentInstance, {
      locationObject: component.locationObject, sellRows: component.sellRows, inventory: component.inventory,
      tradingMode: 'sell', loading: false, loadData: async () => {}, api, notifications: {presentToast: () => {}},
    });
    template.detectChanges();
    const text = template.nativeElement.textContent.replace(/\s+/g, ' ');
    expect(text).toContain('Sell 1 for 50 gold');
    expect(template.nativeElement.querySelector('[aria-label="One more"]')).not.toBeNull();
    ([...template.nativeElement.querySelectorAll('app-button.compact')] as HTMLElement[])
      .find(button => button.textContent!.includes('Sell 1 for'))!.click();
    expect(api.sellItem).toHaveBeenCalledTimes(1);

    template.componentInstance.trading = true;
    template.changeDetectorRef.detectChanges();
    const steppers = [...template.nativeElement.querySelectorAll('.stepper app-button.compact ion-button')] as any[];
    expect(steppers.map(button => button.disabled)).toEqual([true, true]);
    template.componentInstance.tradingMode = 'buy';
    template.componentInstance.trading = true;
    template.componentInstance.locationObject.sellOffers = [offer(4, 'Dagger', 6)];
    template.changeDetectorRef.detectChanges();
    const buy = [...template.nativeElement.querySelectorAll('app-button.compact ion-button')].find((b: any) => b.textContent.trim() === 'Buy') as any;
    expect(buy.disabled).toBeTrue();
  });
});
