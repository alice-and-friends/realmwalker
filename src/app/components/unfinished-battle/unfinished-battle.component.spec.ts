import {CUSTOM_ELEMENTS_SCHEMA} from "@angular/core";
import {ComponentFixture, fakeAsync, flushMicrotasks, TestBed} from '@angular/core/testing';
import {Router} from "@angular/router";
import {Platform} from "@ionic/angular/lazy";
import {of, Subscription} from "rxjs";
import {ApiService} from "../../services/api.service";
import {UserService} from "../../services/user.service";
import {ButtonModule} from "../button/button.module";
import {EndingModule} from "../ending/ending.module";
import {UnfinishedBattleComponent} from "./unfinished-battle.component";

describe('UnfinishedBattleComponent', () => {
  let fixture: ComponentFixture<UnfinishedBattleComponent>;
  let api: jasmine.SpyObj<ApiService>;
  let userService: any;
  let arrive: () => void;
  let router: jasmine.SpyObj<Router>;

  function show(battle = {}, user: any = {
    hp: {current: 40, max: 100, regenPerHour: 0, progress: 0, nextChangeInSeconds: null},
    conditions: [{key: 'poison', name: 'Poisoned', harmful: true, damageType: 'poison', stacks: 1, expiresInSeconds: null, blocksRegeneration: false}],
  }) {
    api = jasmine.createSpyObj('ApiService', ['getBattle', 'abandonBattle']);
    router = jasmine.createSpyObj('Router', ['navigate']);
    router.navigate.and.returnValue(new Promise(resolve => arrive = () => resolve(true)));
    userService = {
      unfinishedBattle: {id: 7, opponentType: 'monsterSpawn', opponentId: 'd', opponentName: 'Iron Boar', ...battle},
      activeUser: user, hpAnchoredAt: 0, activeUserReceivedAt: 0,
      battleEnded: jasmine.createSpy('battleEnded'),
      refresh: jasmine.createSpy('refresh'),
    };
    TestBed.configureTestingModule({
      imports: [ButtonModule, EndingModule],
      declarations: [UnfinishedBattleComponent],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
      providers: [
        {provide: ApiService, useValue: api},
        {provide: UserService, useValue: userService},
        {provide: Router, useValue: router},
        {provide: Platform, useValue: {backButton: {subscribeWithPriority: () => new Subscription()}}},
      ],
    });
    fixture = TestBed.createComponent(UnfinishedBattleComponent);
    fixture.detectChanges();
  }

  const text = () => fixture.nativeElement.textContent as string;
  const opponent = () => fixture.nativeElement.querySelector('app-ending .opponent') as any;
  function click(label: string) {
    [...fixture.nativeElement.querySelectorAll('app-button')].find(button => button.textContent.includes(label)).click();
    fixture.detectChanges();
  }

  it('tells about the battle without loading it', () => {
    show();
    ['Ongoing battle', 'You\'re fighting an Iron Boar.', '40 / 100', 'Poisoned', 'paused'].forEach(part => expect(text()).toContain(part));
    expect(opponent().src).toBe('/assets/icon/light-sabers.svg');
    expect(fixture.nativeElement.querySelector('b').textContent).toBe('Iron Boar');
    expect(api.getBattle).not.toHaveBeenCalled();
  });

  it('makes going on the main button', () => {
    show();
    expect([...fixture.nativeElement.querySelectorAll('app-button ion-button')].map((button: any) => [button.textContent.trim(), button.fill]))
      .toEqual([['Continue', 'solid'], ['Abandon battle', 'outline']]);
  });

  it('makes do with what the server sends', () => {
    show({opponentName: null}, {});
    expect(text()).toContain('You\'re in a battle.');
    TestBed.resetTestingModule();
    show({opponentIcon: 'iron_boar'});
    expect(opponent().src).toBe('/assets/icon/monster/iron_boar.svg');
  });

  it('continues in the battle, and stays until its address is there', fakeAsync(() => {
    show();
    click('Continue');
    expect(router.navigate).toHaveBeenCalledOnceWith(['/battle', 7], {replaceUrl: true});
    expect(userService.unfinishedBattle).not.toBeNull();
    arrive();
    flushMicrotasks();
    expect(userService.unfinishedBattle).toBeNull();
  }));

  it('goes back from the question', () => {
    show();
    click('Abandon battle');
    expect(text()).toContain('Abandon battle?');
    expect(opponent().src).toBe('/assets/icon/light-sabers.svg');
    expect(opponent().classList).toContain('faded');
    click('Keep fighting');
    expect(text()).toContain('Ongoing battle');
    expect(opponent().classList).not.toContain('faded');
    expect(api.abandonBattle).not.toHaveBeenCalled();
  });

  [['fled', '/home'], ['abandoned', '/home'], [null, '/home'], ['won', '/battle'], ['lost', '/battle']].forEach(([endReason, target]) => {
    it(`leads to ${target} after abandoning a battle that ended as ${endReason}`, fakeAsync(() => {
      show();
      api.abandonBattle.and.returnValue(of({ended: true, endReason} as any));
      click('Abandon battle');
      click('Abandon battle');
      expect(userService.battleEnded).toHaveBeenCalledBefore(router.navigate); // Or the map would lead back into it
      expect(userService.refresh).toHaveBeenCalled();
      expect(router.navigate).toHaveBeenCalledOnceWith(target === '/home' ? ['/home'] : ['/battle', 7], {replaceUrl: true});
      arrive();
      flushMicrotasks();
      expect(userService.unfinishedBattle).toBeNull();
    }));
  });
});
