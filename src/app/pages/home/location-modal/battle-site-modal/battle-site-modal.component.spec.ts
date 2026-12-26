import {HttpErrorResponse} from "@angular/common/http";
import {of, throwError} from "rxjs";
import {BattleSiteModalComponent} from "./battle-site-modal.component";

describe('BattleSiteModalComponent', () => {
  let api: any;
  let modalService: any;
  let notifications: any;
  let modal: BattleSiteModalComponent;
  let refreshMap: jasmine.Spy;

  const refusal = (status: number, error: object = {}) => throwError(() => new HttpErrorResponse({status, error}));
  const messages = () => notifications.presentToast.calls.allArgs().map(([message]: [string]) => message);

  beforeEach(() => {
    api = {getDungeon: () => of({searchable: true}), searchDungeon: jasmine.createSpy()};
    modalService = {dismiss: jasmine.createSpy()};
    notifications = {presentToast: jasmine.createSpy()};
    modal = new BattleSiteModalComponent({} as any, modalService, api, notifications, {} as any, {} as any);
    modal.refreshMap = refreshMap = jasmine.createSpy();
  });

  it('closes and updates the map if the site is gone when it opens', () => {
    api.getDungeon = () => refusal(410);
    void modal.loadData();
    expect(messages()).toEqual(['This battle site is gone.']);
    expect(refreshMap).toHaveBeenCalledTimes(1);
    expect(modalService.dismiss).toHaveBeenCalledTimes(1);
  });

  it('closes and updates the map if the site is gone when it is searched', () => {
    void modal.loadData();
    api.searchDungeon.and.returnValue(refusal(410));
    modal.searchDungeon();
    expect(messages()).toEqual(['This battle site is gone.']);
    expect(refreshMap).toHaveBeenCalledTimes(1);
    expect(modalService.dismiss).toHaveBeenCalledTimes(1);
  });

  it('can be searched again after a failure', () => {
    void modal.loadData();
    api.searchDungeon.and.returnValue(refusal(500));
    modal.searchDungeon();
    expect(messages()).toEqual(['Could not search this battle site. Try again.']);
    expect(modal.loading).toBeFalse();
    expect(modalService.dismiss).not.toHaveBeenCalled();

    api.searchDungeon.and.returnValue(of({loot: {empty: true}, dungeon: {searchable: false}}));
    modal.searchDungeon();
    expect(modal.loot).toEqual({empty: true} as any);
    expect(modal.loading).toBeFalse();
  });

  it('leaves a dead player to the death dialog', () => {
    void modal.loadData();
    api.searchDungeon.and.returnValue(refusal(409, {error: 'player_dead', death: null}));
    modal.searchDungeon();
    expect(messages()).toEqual([]);
    expect(modal.loading).toBeFalse();
  });
});
