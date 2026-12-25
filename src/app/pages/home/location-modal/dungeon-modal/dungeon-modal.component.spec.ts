import {HttpErrorResponse} from "@angular/common/http";
import {of, Subject, throwError} from "rxjs";
import {DungeonModalComponent} from "./dungeon-modal.component";

describe('DungeonModalComponent', () => {
  let api: any;
  let modalService: any;
  let notifications: any;
  let router: any;
  let modal: DungeonModalComponent;

  beforeEach(() => {
    api = {startBattle: jasmine.createSpy()};
    modalService = {dismiss: jasmine.createSpy().and.callFake((callback: () => void) => callback())};
    notifications = {presentToast: jasmine.createSpy()};
    router = {navigate: jasmine.createSpy()};
    modal = new DungeonModalComponent({} as any, modalService, api, notifications, {} as any, router);
    modal.locationId = 'dungeon-1';
  });

  function refuse(status: number, error: object = {}) {
    api.startBattle.and.returnValue(throwError(() => new HttpErrorResponse({status, error})));
    modal.battle();
  }

  it('opens the battle', () => {
    api.startBattle.and.returnValue(of({battleId: 1}));
    modal.battle();
    expect(api.startBattle).toHaveBeenCalledOnceWith('dungeon-1');
    expect(router.navigate).toHaveBeenCalledOnceWith(['/battle', 1]);
  });

  it('opens the battle the player is already in', () => {
    refuse(409, {error: 'already_in_battle', battleId: 2});
    expect(router.navigate).toHaveBeenCalledOnceWith(['/battle', 2]);
    expect(notifications.presentToast).not.toHaveBeenCalled();
  });

  it('stays open and says why the battle can\'t start', () => {
    const messages = ['player_down', 'opponent_down', 'opponent_defeated', 'opponent_expired', 'other'].map(reason => {
      refuse(422, {error: 'cannot_start', reason});
      expect(modal.loading || modal.loadingBattle).toBeFalse();
      return notifications.presentToast.calls.mostRecent().args[0];
    });
    expect(new Set(messages).size).toBe(5);
    expect(modalService.dismiss).not.toHaveBeenCalled();
  });

  it('leaves a dead player to the death dialog', () => {
    refuse(409, {error: 'player_dead', death: null});
    expect(modal.loading || modal.loadingBattle).toBeFalse();
    expect(notifications.presentToast).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('ignores a late answer after closing', () => {
    const answer = new Subject();
    api.startBattle.and.returnValue(answer);
    modal.battle();
    modal.ngOnDestroy();
    answer.next({battleId: 1});
    expect(modalService.dismiss).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('can be tried again after a failure', () => {
    refuse(0);
    expect(modal.loading || modal.loadingBattle).toBeFalse();
    expect(notifications.presentToast).toHaveBeenCalledTimes(1);
  });
});
