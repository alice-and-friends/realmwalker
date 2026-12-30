import {CUSTOM_ELEMENTS_SCHEMA} from "@angular/core";
import {TestBed} from "@angular/core/testing";
import {HttpErrorResponse} from "@angular/common/http";
import {of, Subject, throwError} from "rxjs";
import {LootContainer} from "../../../../models/loot-container";
import {ButtonModule} from "../../../../components/button/button.module";
import {ModalsModule} from "../../../../components/modals/modals.module";
import {ItemListModule} from "../../../../components/item-list/item-list.module";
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
    api = {getMonsterSpawn: () => of({searchable: true}), searchMonsterSpawn: jasmine.createSpy()};
    modalService = {dismiss: jasmine.createSpy()};
    notifications = {presentToast: jasmine.createSpy()};
    modal = new BattleSiteModalComponent({} as any, modalService, api, notifications, {} as any, {} as any);
    modal.refreshMap = refreshMap = jasmine.createSpy();
  });

  it('closes and updates the map if the site is gone when it opens', () => {
    api.getMonsterSpawn = () => refusal(410);
    void modal.loadData();
    expect(messages()).toEqual(['This battle site is gone.']);
    expect(refreshMap).toHaveBeenCalledTimes(1);
    expect(modalService.dismiss).toHaveBeenCalledTimes(1);
  });

  it('closes and updates the map if the site is gone when it is searched', () => {
    void modal.loadData();
    api.searchMonsterSpawn.and.returnValue(refusal(410));
    modal.searchMonsterSpawn();
    expect(messages()).toEqual(['This battle site is gone.']);
    expect(refreshMap).toHaveBeenCalledTimes(1);
    expect(modalService.dismiss).toHaveBeenCalledTimes(1);
  });

  it('can be searched again after a failure', () => {
    void modal.loadData();
    api.searchMonsterSpawn.and.returnValue(refusal(500));
    modal.searchMonsterSpawn();
    expect(messages()).toEqual(['Could not search this battle site. Try again.']);
    expect(modal.loading).toBeFalse();
    expect(modalService.dismiss).not.toHaveBeenCalled();

    api.searchMonsterSpawn.and.returnValue(of({loot: {empty: true}, monsterSpawn: {searchable: false}}));
    modal.searchMonsterSpawn();
    expect(modal.loot).toEqual({empty: true} as any);
    expect(modal.loading).toBeFalse();
  });

  it('leaves a dead player to the death dialog', () => {
    void modal.loadData();
    api.searchMonsterSpawn.and.returnValue(refusal(409, {error: 'player_dead', death: null}));
    modal.searchMonsterSpawn();
    expect(messages()).toEqual([]);
    expect(modal.loading).toBeFalse();
  });

  it('is searched once, however often the player taps', () => {
    void modal.loadData();
    api.searchMonsterSpawn.and.returnValue(new Subject());
    modal.searchMonsterSpawn();
    modal.searchMonsterSpawn();
    expect(api.searchMonsterSpawn).toHaveBeenCalledTimes(1);
  });

  it('loads nothing more once it is closed', () => {
    const answer = new Subject();
    void modal.loadData();
    api.searchMonsterSpawn.and.returnValue(answer);
    modal.searchMonsterSpawn();
    modal.returnToMap();
    api.getMonsterSpawn = jasmine.createSpy();
    answer.error(new HttpErrorResponse({status: 403}));
    expect(api.getMonsterSpawn).not.toHaveBeenCalled();
  });

  describe('on screen', () => {
    const BEFORE = 'You have already searched this battle site.';

    function show(alreadySearched = false, values: object = {}) {
      api.getMonsterSpawn = jasmine.createSpy().and.returnValue(of({searchable: !alreadySearched, alreadySearched, ...values}));
      TestBed.configureTestingModule({
        imports: [ButtonModule, ItemListModule, ModalsModule],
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
      return {text, fixture, search: () => fixture.componentInstance.searchMonsterSpawn()};
    }

    const found = (loot: object) => of({loot: new LootContainer(loot), monsterSpawn: {searchable: false, alreadySearched: true}});

    it('is a sheet with its own heading that closes with the X', () => {
      const {fixture} = show();
      expect(fixture.nativeElement.querySelector('app-sheet ion-toolbar h1').textContent).toBe('Battle site');
      expect(fixture.nativeElement.querySelector('ion-title')).toBeNull();
      fixture.nativeElement.querySelector('app-close-button ion-button').click();
      expect(modalService.dismiss).toHaveBeenCalledTimes(1);
    });

    it('tells what the first search gave, and not that it was searched before', () => {
      [{loot: {empty: false, gold: 12}, result: '12 gold coins'}, {loot: {empty: true}, result: 'You found nothing.'}].forEach(({loot, result}) => {
        const {text, search} = show();
        expect(text()).toContain('Search the area');
        api.searchMonsterSpawn.and.returnValue(found(loot));
        search();
        expect(text()).toContain(result);
        expect(text()).not.toContain(BEFORE);
        expect(text()).toContain('Journey onwards');
        TestBed.resetTestingModule();
      });
    });

    it('lists the finds, also what a dead player lost', () => {
      const {text, search} = show();
      const potion = {name: 'Health Potion', icon: 'health-potion', type: 'miscellaneous', rarity: null, bonuses: []};
      const spear = {name: 'Spear', icon: 'spear', type: 'weapon', rarity: 'uncommon', twoHanded: true, bonuses: []};
      api.searchMonsterSpawn.and.returnValue(found({empty: false, gold: 24, items: [potion, spear]}));
      search();
      expect(text().replace(/\s+/g, ' ')).toMatch(/You found ?24 gold coins ?Added to your gold ?Spear ?uncommon weapon, two-handed ?Health Potion ?miscellaneous/);
    });

    it('says that it is searching until the answer comes', () => {
      const {text, search} = show();
      expect(text()).toContain('You can search a battle site once.');
      const answer = new Subject<any>();
      api.searchMonsterSpawn.and.returnValue(answer);
      search();
      expect(text()).toContain('You search the area');
      expect(text()).toContain('Searching');
      expect(text()).not.toContain('once');
      answer.error(new HttpErrorResponse({status: 500}));
      expect(text()).toContain('Search the area');
      expect(text()).toContain('You can search a battle site once.');
    });

    it('shows a busy button while it searches', () => {
      const {text, search, fixture} = show();
      api.searchMonsterSpawn.and.returnValue(new Subject());
      search();
      text();
      const button = fixture.nativeElement.querySelector('ion-content app-button');
      expect(button.querySelector('ion-spinner')).not.toBeNull();
      expect(button.querySelector('ion-button').disabled).toBeTrue();
    });

    it('says how long the site stays, if the server tells', () => {
      const HOUR = 3_600_000;
      [[46.5 * HOUR, 'Gone in 46 hours'], [HOUR + 1_000, 'Gone in 1 hour'], [HOUR - 1_000, 'Gone in 59 minutes'], [-1, 'Gone in less than a minute']]
        .forEach(([left, expected]) => {
          expect(show(false, {goneAt: new Date(Date.now() + (left as number))}).text()).toContain(expected as string);
          TestBed.resetTestingModule();
        });
      expect(show().text()).not.toContain('Gone in');
    });

    it('says that it was searched before when the player comes back', () => {
      const {text} = show(true);
      expect(text()).toContain(BEFORE);
      expect(text()).not.toContain('You found');
      expect(text()).not.toContain('Search the area');
    });

    it('says so too when the answer to the first try got lost', () => {
      const {text, search} = show();
      api.getMonsterSpawn.and.returnValue(of({searchable: false, alreadySearched: true}));
      api.searchMonsterSpawn.and.returnValue(refusal(403));
      search();
      expect(text()).toContain(BEFORE);
      expect(messages()).toEqual([]);
    });
  });
});
