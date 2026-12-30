import {CUSTOM_ELEMENTS_SCHEMA} from "@angular/core";
import {TestBed} from "@angular/core/testing";
import {Router} from "@angular/router";
import {HttpErrorResponse} from "@angular/common/http";
import {of, Subject, throwError} from "rxjs";
import {ButtonModule} from "../../../../components/button/button.module";
import {ModalsModule} from "../../../../components/modals/modals.module";
import {AnalyticsService} from "../../../../services/analytics.service";
import {ApiService} from "../../../../services/api.service";
import {ModalService} from "../../../../services/modal.service";
import {NotificationService} from "../../../../services/notification.service";
import {UserService} from "../../../../services/user.service";
import {MonsterSpawnModalComponent} from "./monster-spawn-modal.component";

describe('MonsterSpawnModalComponent', () => {
  let api: any;
  let modalService: any;
  let notifications: any;
  let router: any;
  let modal: MonsterSpawnModalComponent;
  let refreshMap: jasmine.Spy;

  beforeEach(() => {
    api = {startBattle: jasmine.createSpy()};
    modalService = {dismiss: jasmine.createSpy().and.callFake((callback: () => void) => callback())};
    notifications = {presentToast: jasmine.createSpy()};
    router = {navigate: jasmine.createSpy()};
    modal = new MonsterSpawnModalComponent({} as any, modalService, api, notifications, {} as any, router);
    modal.locationId = 'monster-spawn-1';
    modal.refreshMap = refreshMap = jasmine.createSpy();
  });

  function refuse(status: number, error: object = {}) {
    api.startBattle.and.returnValue(throwError(() => new HttpErrorResponse({status, error})));
    modal.battle();
  }

  it('opens the battle', () => {
    api.startBattle.and.returnValue(of({battleId: 1}));
    modal.battle();
    expect(api.startBattle).toHaveBeenCalledOnceWith('monster-spawn-1');
    expect(router.navigate).toHaveBeenCalledOnceWith(['/battle', 1]);
  });

  it('opens the battle the player is already in', () => {
    refuse(409, {error: 'already_in_battle', battleId: 2});
    expect(router.navigate).toHaveBeenCalledOnceWith(['/battle', 2]);
    expect(notifications.presentToast).not.toHaveBeenCalled();
  });

  it('stays open and says why the battle can\'t start', () => {
    const messages = ['player_down', 'other'].map(reason => {
      refuse(422, {error: 'cannot_start', reason});
      expect(modal.loading || modal.loadingBattle).toBeFalse();
      return notifications.presentToast.calls.mostRecent().args[0];
    });
    expect(new Set(messages).size).toBe(2);
    expect(modalService.dismiss).not.toHaveBeenCalled();
    expect(refreshMap).not.toHaveBeenCalled();
  });

  it('says that the monster is gone, closes and updates the map', () => {
    modalService.dismiss = jasmine.createSpy();
    const messages = ['opponent_down', 'opponent_defeated', 'opponent_expired'].map((reason, index) => {
      refuse(422, {error: 'cannot_start', reason});
      expect(modalService.dismiss).toHaveBeenCalledTimes(index + 1);
      expect(refreshMap).toHaveBeenCalledTimes(index + 1);
      return notifications.presentToast.calls.mostRecent().args[0];
    });
    expect(messages[0]).toBe('This monster is already down.');
    expect(new Set(messages).size).toBe(3);
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('updates the map if the monster turns out to be defeated', () => {
    api.getMonsterSpawn = jasmine.createSpy().and.returnValue(of({status: 'active'}));
    void modal.loadData();
    expect(modal.defeated).toBeFalse();
    expect(refreshMap).not.toHaveBeenCalled();

    api.getMonsterSpawn.and.returnValue(of({status: 'defeated'}));
    void modal.loadData();
    expect(modal.defeated).toBeTrue();
    expect(refreshMap).toHaveBeenCalledTimes(1);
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

  describe('opening it', () => {
    const load = (status: number, error: object = {}) => {
      api.getMonsterSpawn = jasmine.createSpy().and.returnValue(throwError(() => new HttpErrorResponse({status, error})));
      void modal.loadData();
    };

    it('closes again and updates the map if the monster has left', () => {
      [410, 404].forEach((status, index) => {
        modalService.dismiss = jasmine.createSpy();
        modal.ngOnDestroy();
        modal = new MonsterSpawnModalComponent({} as any, modalService, api, notifications, {} as any, router);
        modal.refreshMap = refreshMap;
        load(status);
        expect(notifications.presentToast).toHaveBeenCalledWith('This monster is gone.', {error: true});
        expect(refreshMap).toHaveBeenCalledTimes(index + 1);
        expect(modalService.dismiss).toHaveBeenCalledTimes(1);
      });
    });

    it('says when it failed for another reason', () => {
      load(500);
      expect(notifications.presentToast).toHaveBeenCalledOnceWith('Could not load this monster. Try again.', {error: true});
      expect(refreshMap).not.toHaveBeenCalled();
      expect(modalService.dismiss).not.toHaveBeenCalled();
    });

    it('closes nothing else if the player was faster', () => {
      const answer = new Subject();
      modalService.dismiss = jasmine.createSpy();
      api.getMonsterSpawn = () => answer;
      void modal.loadData();
      modal.returnToMap();
      modalService.dismiss.calls.reset();
      answer.error(new HttpErrorResponse({status: 410}));
      expect(modalService.dismiss).not.toHaveBeenCalled();
      expect(notifications.presentToast).not.toHaveBeenCalled();
      expect(refreshMap).toHaveBeenCalledTimes(1);
    });
  });

  it('shows on its buttons that the battle is starting', () => {
    api.getMonsterSpawn = () => of({status: 'active', monster: {name: 'Scorpion', level: 3}});
    api.startBattle.and.returnValue(new Subject());
    TestBed.configureTestingModule({
      imports: [ButtonModule, ModalsModule], declarations: [MonsterSpawnModalComponent], schemas: [CUSTOM_ELEMENTS_SCHEMA],
      providers: [{provide: ApiService, useValue: api}, {provide: ModalService, useValue: modalService}, {provide: Router, useValue: router},
        ...[AnalyticsService, NotificationService, UserService].map(provide => ({provide, useValue: {}}))],
    });
    const fixture = TestBed.createComponent(MonsterSpawnModalComponent);
    fixture.detectChanges();
    const [change, battle]: HTMLElement[] = [...fixture.nativeElement.querySelectorAll('ion-content app-button')];
    expect([change, battle].map(button => button.textContent!.trim())).toEqual(['Change equipment', 'Battle!']);
    expect((battle as any).querySelector('ion-button').color).toBe('danger');
    battle.click();
    fixture.changeDetectorRef.detectChanges();
    expect([change, battle].map(button => button.textContent!.trim())).toEqual(['Change equipment', 'Starting']);
    expect([change, battle].map(button => (button.querySelector('ion-button') as any).disabled)).toEqual([true, true]);
  });

  it('is a sheet that closes with the X', () => {
    modalService.dismiss = jasmine.createSpy();
    TestBed.configureTestingModule({
      imports: [ModalsModule], declarations: [MonsterSpawnModalComponent], schemas: [CUSTOM_ELEMENTS_SCHEMA],
      providers: [{provide: ApiService, useValue: {getMonsterSpawn: () => new Subject()}}, {provide: ModalService, useValue: modalService},
        ...[AnalyticsService, NotificationService, Router, UserService].map(provide => ({provide, useValue: {}}))],
    });
    const fixture = TestBed.createComponent(MonsterSpawnModalComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('app-sheet ion-title').textContent).toBe('Encounter');
    fixture.nativeElement.querySelector('app-close-button ion-button').click();
    expect(modalService.dismiss).toHaveBeenCalledTimes(1);
  });
});
