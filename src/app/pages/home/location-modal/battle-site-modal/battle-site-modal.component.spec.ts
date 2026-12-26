import {CUSTOM_ELEMENTS_SCHEMA} from "@angular/core";
import {TestBed} from "@angular/core/testing";
import {HttpErrorResponse} from "@angular/common/http";
import {of, Subject, throwError} from "rxjs";
import {LootContainer} from "../../../../models/loot-container";
import {AnalyticsService} from "../../../../services/analytics.service";
import {ApiService} from "../../../../services/api.service";
import {ModalService} from "../../../../services/modal.service";
import {NotificationService} from "../../../../services/notification.service";
import {UserService} from "../../../../services/user.service";
import {Router} from "@angular/router";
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

  it('is searched once, however often the player taps', () => {
    void modal.loadData();
    api.searchDungeon.and.returnValue(new Subject());
    modal.searchDungeon();
    modal.searchDungeon();
    expect(api.searchDungeon).toHaveBeenCalledTimes(1);
  });

  it('loads nothing more once it is closed', () => {
    const answer = new Subject();
    void modal.loadData();
    api.searchDungeon.and.returnValue(answer);
    modal.searchDungeon();
    modal.returnToMap();
    api.getDungeon = jasmine.createSpy();
    answer.error(new HttpErrorResponse({status: 403}));
    expect(api.getDungeon).not.toHaveBeenCalled();
  });

  describe('on screen', () => {
    const BEFORE = 'You\'ve searched this area before';

    function show(alreadySearched = false) {
      api.getDungeon = jasmine.createSpy().and.returnValue(of({searchable: !alreadySearched, alreadySearched}));
      TestBed.configureTestingModule({
        declarations: [BattleSiteModalComponent],
        schemas: [CUSTOM_ELEMENTS_SCHEMA],
        providers: [
          {provide: AnalyticsService, useValue: {}},
          {provide: ApiService, useValue: api},
          {provide: ModalService, useValue: modalService},
          {provide: NotificationService, useValue: notifications},
          {provide: UserService, useValue: {}},
          {provide: Router, useValue: {}},
        ],
      });
      const fixture = TestBed.createComponent(BattleSiteModalComponent);
      const text = () => {
        fixture.changeDetectorRef.detectChanges();
        return fixture.nativeElement.textContent;
      };
      text();
      return {text, search: () => fixture.componentInstance.searchDungeon()};
    }

    const found = (loot: object) => of({loot: new LootContainer(loot), dungeon: {searchable: false, alreadySearched: true}});

    it('tells what the first search gave, and not that it was searched before', () => {
      [{loot: {empty: false, gold: 12}, result: '12 gold coins'}, {loot: {empty: true}, result: 'You found nothing.'}].forEach(({loot, result}) => {
        const {text, search} = show();
        expect(text()).toContain('Search the area');
        api.searchDungeon.and.returnValue(found(loot));
        search();
        expect(text()).toContain(result);
        expect(text()).not.toContain(BEFORE);
        expect(text()).toContain('Journey onwards');
        TestBed.resetTestingModule();
      });
    });

    it('says that it was searched before when the player comes back', () => {
      const {text} = show(true);
      expect(text()).toContain(BEFORE);
      expect(text()).not.toContain('You found');
      expect(text()).not.toContain('Search the area');
    });

    it('says so too when the answer to the first try got lost', () => {
      const {text, search} = show();
      api.getDungeon.and.returnValue(of({searchable: false, alreadySearched: true}));
      api.searchDungeon.and.returnValue(refusal(403));
      search();
      expect(text()).toContain(BEFORE);
      expect(messages()).toEqual([]);
    });
  });
});
