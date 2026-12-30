import {CUSTOM_ELEMENTS_SCHEMA} from "@angular/core";
import {ComponentFixture, discardPeriodicTasks, fakeAsync, flush, flushMicrotasks, TestBed, tick} from '@angular/core/testing';
import {ActivatedRoute, Router} from "@angular/router";
import {Platform} from "@ionic/angular/lazy";
import {of, Subject, Subscription, throwError} from "rxjs";
import {Battle, BattleTurnResult} from "../../models/battle";
import {buttonColors, DARK_MODE, inLightMode} from "../../../theme/light-mode.testing";
import {ApiService} from "../../services/api.service";
import {ButtonModule} from "../../components/button/button.module";
import {EndingModule} from "../../components/ending/ending.module";
import {HpRefreshService} from "../../services/hp-refresh.service";
import {DeathService} from "../../services/death.service";
import {ModalService} from "../../services/modal.service";
import {UserService} from "../../services/user.service";
import {BattleLogModalComponent} from "./battle-log-modal/battle-log-modal.component";
import {BattleStatsComponent} from "./battle-stats/battle-stats.component";
import {EVENT_MS, SLOW_AFTER_MS, TAP_GUARD_MS, TIMEOUT_MS} from "./battle-story";
import {battleData, bleeding, death, poison, told, turnData, used} from "./battle-test-data";
import {TypedTextModule} from "../../components/typed-text/typed-text.module";
import {ItemListModule} from "../../components/item-list/item-list.module";
import {PlayerStatusComponent} from "../../components/ending/player-status/player-status.component";
import {BattleLootComponent} from "./battle-loot/battle-loot.component";
import {XpGainedComponent} from "./xp-gained/xp-gained.component";
import {BattlePage, DEATH_ANSWER_MS, RECENT_MS, ROWS_WITH_QUOTE} from './battle.page';

describe('BattlePage', () => {
  let fixture: ComponentFixture<BattlePage>;
  let page: BattlePage;
  let answer: Subject<BattleTurnResult>;
  let api: jasmine.SpyObj<ApiService>;
  let router: jasmine.SpyObj<Router>;
  let userService: any;
  let updates: Subject<'received' | 'failed'>;
  let hpRefresh: jasmine.SpyObj<HpRefreshService>;
  let stopHpRefresh: jasmine.Spy;
  let modalService: jasmine.SpyObj<ModalService>;
  let deathService: jasmine.SpyObj<DeathService>;
  let release: jasmine.Spy;
  let reducedMotion: boolean;

  beforeEach(() => {
    document.documentElement.classList.add('hydrated'); // Ionic hides the page until it has started, and hidden elements get no focus
    answer = new Subject();
    reducedMotion = false;
    spyOnProperty(document, 'hidden').and.returnValue(false);
    spyOn(window, 'matchMedia').and.callFake(() => ({matches: reducedMotion}) as MediaQueryList);
    api = jasmine.createSpyObj('ApiService', ['getBattle', 'submitBattleAction', 'abandonBattle']);
    api.submitBattleAction.and.returnValue(answer);
    router = jasmine.createSpyObj('Router', ['navigate']);
    updates = new Subject();
    userService = {refresh: jasmine.createSpy('refresh'), userUpdates$: updates, activeUser: undefined, hpAnchoredAt: 0, activeUserReceivedAt: 0, battle: null,
      battleStarted: jasmine.createSpy('battleStarted').and.callFake((battle: any) => userService.battle = battle),
      battleEnded: jasmine.createSpy('battleEnded').and.callFake(() => userService.battle = null),
    };
    stopHpRefresh = jasmine.createSpy('stopHpRefresh');
    hpRefresh = jasmine.createSpyObj('HpRefreshService', {start: stopHpRefresh});
    modalService = jasmine.createSpyObj('ModalService', ['new', 'dismiss']);
    release = jasmine.createSpy();
    deathService = jasmine.createSpyObj('DeathService', {hold: release});
    TestBed.configureTestingModule({
      imports: [ButtonModule, EndingModule, ItemListModule, TypedTextModule],
      declarations: [BattlePage, BattleStatsComponent, BattleLootComponent, XpGainedComponent],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
      providers: [
        {provide: ApiService, useValue: api},
        {provide: Router, useValue: router},
        {provide: UserService, useValue: userService},
        {provide: ModalService, useValue: modalService},
        {provide: DeathService, useValue: deathService},
        {provide: HpRefreshService, useValue: hpRefresh},
        {provide: Platform, useValue: {backButton: {subscribeWithPriority: () => new Subscription()}}},
        {provide: ActivatedRoute, useValue: {snapshot: {paramMap: new Map([['id', '1']])}}},
      ],
    });
    fixture = TestBed.createComponent(BattlePage);
    page = fixture.componentInstance;
  });

  const element = (): HTMLElement => fixture.nativeElement;
  const all = (selector: string) => Array.from(element().querySelectorAll<HTMLElement>(selector));
  const text = (selector: string) => element().querySelector(selector)?.textContent?.replace(/\s+/g, ' ').trim();
  const button = (label: string) => all('button, app-button').find(({textContent}) => textContent!.trim().startsWith(label)) as HTMLButtonElement;

  function open(values: object = {}) {
    api.getBattle.and.returnValue(of(new Battle(battleData(values))));
    page.ionViewWillEnter();
    tick(TAP_GUARD_MS);
    fixture.detectChanges();
  }

  function click(label: string) {
    button(label).click();
    fixture.detectChanges();
  }

  // After the 3 s of the line about the player's move
  function answerAndTell(data: object = turnData()) {
    answer.next(new BattleTurnResult(data));
    tick(EVENT_MS);
    fixture.detectChanges();
  }

  it('shows both fighters, the turn and the moves', fakeAsync(() => {
    open({opponent: {...battleData().opponent, conditions: [poison, bleeding, {key: 'x', name: 'Forever', stacks: 1, turnsLeft: null}]}});
    expect(api.getBattle).toHaveBeenCalledOnceWith('1');
    expect(text('h1')).toBe('Turn 3');
    expect(text('.opponent h2')).toBe('Fire Snake');
    expect(text('.opponent .numbers')).toBe('Level 5 49 / 100'.replace('5 ', '5'));
    expect(all('.opponent li').map(li => li.textContent!.replace(/\s+/g, ' ').trim()))
      .toEqual(['Poisoned ×2', 'Bleeding', 'Forever']);
    expect(all('.move .name').map(name => name.textContent)).toEqual(['Unarmed Strike', 'Health Potion']);
    expect(text('.move .description')).toBe('A plain punch');
    const bar = element().querySelector('.player [role=progressbar]')!;
    expect(['aria-valuenow', 'aria-valuemax', 'aria-label'].map(name => bar.getAttribute(name))).toEqual(['62', '100', 'HP of Alice']);
    expect(element().querySelector<HTMLElement>('.player .fill')!.style.width).toBe('62%');
    expect((element().querySelector('.opponent .picture ion-icon') as any).src).toBe('/assets/icon/monster/fire-snake.svg');
    page.ngOnDestroy();
  }));

  it('gives conditions, descriptions and the story the colors of their damage types', fakeAsync(() => {
    const types = (selector: string) => all(`${selector} [data-damage-type]`).map(part => [part.textContent, part.dataset['damageType']]);
    open({opponent: {...battleData().opponent, conditions: [poison, {...bleeding, damageType: null}]}});
    expect(all('.opponent li').map(li => li.dataset['damageType'])).toEqual(['poison', undefined]);
    expect(types('.move')).toEqual([['20 HP', 'healing']]);
    click('Unarmed Strike');
    expect(types('.story')).toEqual([]);
    answerAndTell();
    expect(types('.story')).toEqual([['One', 'poison']]);
    page.ngOnDestroy();
  }));

  it('replaces the moves by the story, and brings them back', fakeAsync(() => {
    open();
    click('Unarmed Strike');
    expect(all('.move').length).toBe(0);
    expect(button('Flee').disabled).toBeTrue();
    expect(text('[role=status]')).toBe('You use Unarmed Strike.');
    expect(text('.hints')).toBe('Tap to skip ahead'); // It has its 3 s, like the story
    expect(all('.progress .fill').length).toBe(1);
    expect(all('.dots').length).toBe(0);
    tick(EVENT_MS);
    fixture.detectChanges();
    expect(all('.dots i').length).toBe(3);
    expect(all('.progress').length).toBe(0);
    tick(SLOW_AFTER_MS - EVENT_MS);
    fixture.detectChanges();
    expect(text('[role=status]')).toContain('This is taking longer than usual.');

    answer.next(new BattleTurnResult(turnData()));
    fixture.detectChanges();
    expect(text('[role=status] .spoken')).toBe('One.');
    expect(text('.hints')).toBe('Tap to skip ahead'); // No counter
    expect(getComputedStyle(button('Tap to skip ahead')).fontSize).toBe('12px');
    expect(element().querySelector<HTMLElement>('.opponent .fill')!.style.width).toBe('40%');

    const progress = element().querySelector('.progress .fill');
    tick(TAP_GUARD_MS);
    click('Tap to skip ahead'); // One event, though the box around it listens too
    expect(text('.story .text')).toBe('Two.');
    expect(element().querySelector('.progress .fill')).not.toBe(progress); // Starts again
    element().querySelector<HTMLElement>('.area')!.click();
    fixture.detectChanges();
    expect(text('.story .text')).toBe('Three.');
    tick(EVENT_MS);
    fixture.detectChanges();
    expect(all('.move').length).toBe(2);
    expect(text('h1')).toBe('Turn 4');
    page.ngOnDestroy();
  }));

  it('keeps up to three earlier lines above the newest, out of the screen reader\'s way', fakeAsync(() => {
    const older = () => all('.older p').map(line => line.querySelector('.spoken')?.textContent ?? line.textContent!.trim());
    open({log: [{turn: 1, lines: [{text: 'Long ago.'}]}, {turn: 2, lines: [{text: 'Before.'}, {text: 'Earlier.'}]}]});
    expect(older()).toEqual([]); // Choosing
    click('Unarmed Strike');
    expect(older()).toEqual(['Long ago.', 'Before.', 'Earlier.']); // Waiting, above what the player does
    const data = turnData();
    data.battle.log = [{turn: 1, lines: [{text: 'Long ago.'}]}, {turn: 2, lines: [{text: 'Before.'}, {text: 'Earlier.'}]}, data.battle.log[1]];
    answerAndTell(data);
    expect(older()).toEqual(['Before.', 'Earlier.', 'You use Unarmed Strike.']);
    expect(element().querySelector('.older')!.getAttribute('aria-hidden')).toBe('true');
    expect(element().querySelector('[role=status] .older')).toBeNull();

    const kept = all('.older p')[1];
    tick(EVENT_MS);
    fixture.detectChanges();
    expect(older()).toEqual(['Earlier.', 'You use Unarmed Strike.', 'One.']);
    expect(all('.older p')[0]).toBe(kept); // The same element, so it can move and fade
    expect(all('.older p')[2].querySelector('[data-damage-type=poison]')!.textContent).toBe('One');
    expect(text('.story .text')).toBe('Two.');
    page.ngOnDestroy();
    flush();
  }));

  it('has the line about the move where the newest line of the story is', fakeAsync(() => {
    const fromBottom = () => Math.round(element().querySelector('.area')!.getBoundingClientRect().bottom
      - element().querySelector('.story .text')!.getBoundingClientRect().bottom);
    const settle = () => document.getAnimations()
      .filter(animation => animation.effect!.getComputedTiming().iterations !== Infinity) // The dots go on
      .forEach(animation => animation.finish());
    open();
    click('Unarmed Strike');
    settle();
    const tellingMove = fromBottom();
    tick(EVENT_MS);
    fixture.detectChanges();
    expect(all('.dots').length).toBe(1);
    const waiting = fromBottom();
    answer.next(new BattleTurnResult(turnData()));
    fixture.detectChanges();
    settle();
    expect([tellingMove, waiting]).toEqual([fromBottom(), fromBottom()]);
    page.ngOnDestroy();
    flush();
  }));

  // Known since 2026-12-28 for the first turn, and in every turn while the line about the move was replaced by the first event
  it('moves the line about the move up when the first event arrives, also in the first turn', fakeAsync(() => {
    open();
    for (let turn = 0; turn < 2; turn++) {
      click('Unarmed Strike');
      const newest = element().querySelector('.newest');
      button('Tap to skip ahead').focus();
      answer.next(new BattleTurnResult(turnData()));
      fixture.detectChanges();
      expect(element().querySelector('.newest')).toBe(newest); // A fast answer doesn't interrupt its arrival
      tick(EVENT_MS);
      fixture.detectChanges();
      expect(text('.story .text .spoken')).toBe('One.');
      expect(element().querySelector('.newest')).not.toBe(newest); // Arrives
      expect(text('.older p:last-child .spoken') ?? text('.older p:last-child')).toBe('You use Unarmed Strike.');
      expect(document.activeElement).toBe(button('Tap to skip ahead')); // Keeps the focus
      tick(3 * EVENT_MS + TAP_GUARD_MS);
      fixture.detectChanges();
    }
    page.ngOnDestroy();
  }));

  it('shows the player alone when the opponent is gone', fakeAsync(() => {
    open({opponent: null});
    expect(element().querySelector('.opponent')).toBeNull();
    expect(text('.player h2')).toBe('Alice');
    page.ngOnDestroy();
  }));

  it('has no progress bar with reduced motion', fakeAsync(() => {
    reducedMotion = true;
    open();
    click('Unarmed Strike');
    answer.next(new BattleTurnResult(turnData()));
    fixture.detectChanges();
    expect(text('.hints')).toBe('Tap to go on');
    expect(element().querySelector('.progress .track')).toBeNull();
    page.ngOnDestroy();
  }));

  it('offers to try again without an answer', fakeAsync(() => {
    open();
    click('Health Potion');
    tick(TIMEOUT_MS);
    fixture.detectChanges();
    expect(text('[role=status]')).toBe('No answer from the server Your fight is safe. Check your connection and try again.'.replace('server ', 'server'));
    expect(button('Try again').tagName).toBe('APP-BUTTON');
    inLightMode(() => expect(buttonColors(button('Try again'))).toEqual(DARK_MODE)); // The page is always dark
    click('Try again');
    const calls = api.submitBattleAction.calls.allArgs();
    expect(calls.length).toBe(2);
    expect(calls[1]).toEqual(calls[0]);
    page.ngOnDestroy();
  }));

  describe('the log', () => {
    let dismissed: (() => void) | undefined;
    let modal: any;

    beforeEach(() => {
      dismissed = undefined;
      modal = {
        present: jasmine.createSpy('present').and.resolveTo(),
        onDidDismiss: () => new Promise<void>(resolve => dismissed = resolve),
        remove: jasmine.createSpy('remove'),
      };
      modalService.dismiss.and.callFake(async () => dismissed?.());
      modalService.new.and.resolveTo(modal);
    });

    it('stops the story until it is closed', fakeAsync(() => {
      open();
      click('Unarmed Strike');
      answerAndTell();
      tick(1_000);
      click('Log');
      click('Log');
      expect(modalService.new).toHaveBeenCalledTimes(1);
      const options = modalService.new.calls.first().args[0];
      expect(options.component).toBe(BattleLogModalComponent);
      expect(options.componentProps!['log']).toEqual([{turn: 2, lines: [{text: 'Earlier.'}]}, {turn: 3, lines: [used, told[0]]}]);
      tick(60_000);
      expect(page.story.text).toBe('One.');

      dismissed!();
      tick(EVENT_MS);
      expect(page.story.text).toBe('Two.');
      page.ngOnDestroy();
    }));

    it('closes with the page', fakeAsync(() => {
      open();
      click('Log');
      flushMicrotasks();
      page.ionViewWillLeave();
      expect(modalService.dismiss).toHaveBeenCalledTimes(1);
    }));

    it('does not open after leaving', fakeAsync(() => {
      open();
      click('Log');
      page.ionViewWillLeave();
      flushMicrotasks();
      expect(modal.present).not.toHaveBeenCalled();
      expect(modalService.dismiss).toHaveBeenCalledTimes(1);
      expect(modal.remove).toHaveBeenCalled();
    }));
  });

  describe('its ending', () => {
    const rewards = {xpGained: 120, levelBefore: 4, levelAfter: 4};
    const poisoned = {key: 'poison', name: 'Poisoned', harmful: true, damageType: 'poison', stacks: 1, expiresInSeconds: 28, blocksRegeneration: false};

    // The last turn, up to its only event
    function playLast(values: object) {
      open();
      click('Unarmed Strike');
      answerAndTell({
        battle: battleData({status: 'completed', player: {...battleData().player, hp: 44}, ...values}),
        events: [used, {text: 'The last blow.'}],
      });
    }

    function toTheEnd() {
      tick(EVENT_MS + TAP_GUARD_MS);
      fixture.detectChanges();
    }

    function receive(user: object = {}) {
      userService.activeUser = {
        dead: false,
        hp: {current: 41, max: 100, regenPerHour: 0, progress: 0, nextChangeInSeconds: null},
        conditions: [],
        preferences: {},
        ...user,
      };
      userService.activeUserReceivedAt = userService.hpAnchoredAt = Date.now();
      updates.next('received');
      fixture.detectChanges();
    }

    const title = () => text('app-ending h1');
    const outcome = () => all('.outcome > *').map(({tagName}) => tagName.toLowerCase());

    it('replaces the battle once the last event has had its time', fakeAsync(() => {
      playLast({endReason: 'won', rewards});
      expect(userService.refresh).toHaveBeenCalledTimes(1); // Already, so the numbers are there in time
      receive();
      tick(EVENT_MS - 1);
      fixture.detectChanges();
      expect(text('[role=status]')).toBe('The last blow.');
      expect(title()).toBeUndefined();
      tick(1);
      fixture.detectChanges();
      expect(title()).toBe('Victory!');
      expect(document.activeElement?.textContent).toBe('Victory!');
      expect(element().querySelector('.battle')).toBeNull();
      expect(text('.quote-box')).toBe('With valor and determination, you have conquered the beast.');
      expect(text('app-xp-gained')).toBe('You gained 120 xp');
      expect(element().textContent).not.toContain('oot'); // The server says nothing about it
      expect(text('app-player-status .hp')).toBe('41 / 100');
      expect(outcome()).toEqual(['app-xp-gained']);
      expect(hpRefresh.start).toHaveBeenCalledTimes(1);
      expect(userService.refresh).toHaveBeenCalledTimes(1);
      page.ngOnDestroy();
      fixture.destroy();
    }));

    it('leads to the map without waiting for the server, and stays until the page has gone', fakeAsync(() => {
      playLast({endReason: 'fled'});
      toTheEnd();
      expect(title()).toBe('You got away');
      expect(text('app-player-status .hp')).toBe('44 / 100'); // As the battle left it
      expect(element().querySelector('app-xp-gained')).toBeNull();
      click('Journey onwards');
      expect(router.navigate).toHaveBeenCalledOnceWith(['/home']);
      page.ionViewWillLeave();
      fixture.detectChanges();
      expect(title()).toBe('You got away');
      expect(stopHpRefresh).toHaveBeenCalled();
      expect(userService.refresh).toHaveBeenCalledTimes(2);
      page.ionViewDidLeave();
      expect(page.story.isOpen).toBeFalse();
      fixture.destroy();
    }));

    it('ignores a tap that was meant for the story', fakeAsync(() => {
      playLast({endReason: 'won'});
      tick(EVENT_MS);
      fixture.detectChanges();
      click('Journey onwards');
      expect(router.navigate).not.toHaveBeenCalled();
      page.ngOnDestroy();
      fixture.destroy();
    }));

    describe('with loot', () => {
      const tail = {name: 'Snake Skin', icon: 'snake-skin', type: 'creature_product', rarity: 'common', bonuses: []};
      const loot = (count: number, gold = 24) => ({...rewards, loot: {empty: !count && !gold, gold, items: Array(count).fill(tail)}});
      const rows = () => all('app-item-list ion-row').length;
      const compact = () => !!element().querySelector('app-ending .small');

      function win(battleRewards: object, user: object = {}) {
        playLast({endReason: 'won', rewards: battleRewards});
        receive(user);
        toTheEnd();
      }

      it('shows it after the xp, with HP and the way to the map below', fakeAsync(() => {
        win(loot(2));
        expect(outcome()).toEqual(['app-xp-gained', 'app-battle-loot']);
        expect(text('app-battle-loot h2')).toBe('Loot from the fire snake');
        expect(rows()).toBe(3);
        expect(element().querySelector('.quote-box')).not.toBeNull();
        expect(all('.footer > *').map(({tagName}) => tagName)).toEqual(['APP-PLAYER-STATUS', 'APP-BUTTON']);
        page.ngOnDestroy();
        fixture.destroy();
      }));

      it('makes room for a long list', fakeAsync(() => {
        win(loot(ROWS_WITH_QUOTE));
        expect(compact()).toBeTrue();
        expect(text('app-battle-loot .heading')).toContain('4 items');
        expect(element().querySelector('.quote-box')).toBeNull();
        page.ngOnDestroy();
        fixture.destroy();
      }));

      it('makes room for a condition, also once it is over', fakeAsync(() => {
        win(loot(1), {conditions: [poisoned]});
        expect(compact()).toBeTrue();
        receive();
        expect(compact()).toBeTrue();
        page.ngOnDestroy();
        fixture.destroy();
      }));

      it('says so when there was none', fakeAsync(() => {
        win(loot(0, 0), {conditions: [poisoned]});
        expect(text('.outcome')).toContain('The fire snake carried nothing of value.');
        expect(rows()).toBe(0);
        expect(compact()).toBeFalse();
        page.ngOnDestroy();
        fixture.destroy();
      }));

      it('shows it again for an old battle, and without its monster', fakeAsync(() => {
        open({status: 'completed', endReason: 'won', rewards: loot(1), opponent: null, endedAt: new Date(0).toISOString()});
        expect(text('app-battle-loot h2')).toBe('Loot from the monster');
        expect(rows()).toBe(2);
        page.ngOnDestroy();
        fixture.destroy();
      }));
    });

    it('uses nothing of today for an old battle', fakeAsync(() => {
      open({status: 'completed', endReason: 'won', rewards, endedAt: new Date(Date.now() - RECENT_MS).toISOString()});
      receive({conditions: [poisoned]});
      expect(title()).toBe('Victory!');
      expect(text('.outcome')).toBe('You gained 120 xp');
      expect(outcome()).toEqual(['app-xp-gained']);
      expect(button('Journey onwards')).toBeDefined();
      page.ngOnDestroy();
    }));

    it('shows HP and conditions of a battle that ended moments ago', fakeAsync(() => {
      open({status: 'completed', endReason: 'fled', endedAt: new Date(Date.now() - 5_000).toISOString()});
      expect(element().querySelector('app-player-status')).toBeNull();
      receive({conditions: [poisoned]});
      expect(text('app-player-status li')).toBe('Poisoned28 s');
      page.ngOnDestroy();
      fixture.destroy();
    }));

    it('looks like the death dialog after a defeat, which is let in at once', fakeAsync(() => {
      playLast({endReason: 'lost', death});
      receive({dead: true});
      expect(release).not.toHaveBeenCalled();
      tick(EVENT_MS);
      fixture.detectChanges();
      expect(release).toHaveBeenCalledTimes(1);
      expect(title()).toBe('Defeat');
      expect(text('app-ending .text')).toBe('You are dead.');
      expect(text('app-death-losses')).toContain('You lost 40 xp.');
      expect(button('Journey onwards')).toBeUndefined();
      receive({dead: false}); // Respawned. Still the same until the map opens.
      expect(text('app-ending .text')).toBe('You are dead.');
      page.ngOnDestroy();
    }));

    it('has a way out of a defeat when the server doesn\'t answer', fakeAsync(() => {
      playLast({endReason: 'lost', death});
      toTheEnd();
      expect(button('Journey onwards')).toBeUndefined();
      updates.next('failed');
      fixture.detectChanges();
      expect(text('app-ending .text')).toBe('You are dead.');
      expect(button('Journey onwards')).toBeDefined();
      page.ngOnDestroy();
    }));

    it('has a way out of a defeat when the answer takes long, and still takes it', fakeAsync(() => {
      playLast({endReason: 'lost', death});
      tick(EVENT_MS + DEATH_ANSWER_MS - 1);
      fixture.detectChanges();
      expect(button('Journey onwards')).toBeUndefined();
      tick(1);
      fixture.detectChanges();
      expect(button('Journey onwards')).toBeDefined();
      receive({dead: true});
      expect(button('Journey onwards')).toBeUndefined();
      page.ngOnDestroy();
    }));

    it('says of an old defeat only what happened', fakeAsync(() => {
      open({status: 'completed', endReason: 'lost', death});
      expect(text('app-ending .text')).toBe('You were defeated.');
      expect(userService.refresh).toHaveBeenCalledTimes(1); // The player can still be dead
      receive();
      expect(text('app-ending .text')).toBe('You were defeated.');
      expect(element().querySelector('.quote-box')).toBeNull();
      expect(text('app-death-losses')).toContain('You lost a Torch.');
      expect(button('Journey onwards')).toBeDefined();
      page.ngOnDestroy();
    }));

    it('knows a defeat the player is still dead of from one before another death', fakeAsync(() => {
      open({status: 'completed', endReason: 'lost', death});
      receive({dead: true, death: {...death, diedAt: '2026-12-26T09:00:00Z'}});
      expect(text('app-ending .text')).toBe('You were defeated.');
      receive({dead: true, death});
      expect(text('app-ending .text')).toBe('You are dead.');
      page.ngOnDestroy();
    }));

    it('is plain for an abandoned battle, and for one that can\'t be opened', fakeAsync(() => {
      open({status: 'abandoned', endReason: 'abandoned', opponent: null});
      expect(title()).toBe('The battle is over');
      expect(button('Journey onwards')).toBeDefined();
      api.getBattle.and.returnValue(throwError(() => ({status: 404})));
      page.ionViewWillEnter();
      fixture.detectChanges();
      expect(title()).toBe('This battle can\'t be opened');
      page.ngOnDestroy();
    }));
  });

  describe('holds back the death dialog', () => {
    it('during the battle, but not after leaving', fakeAsync(() => {
      open();
      tick(60_000);
      expect(release).not.toHaveBeenCalled();
      page.ionViewWillLeave();
      expect(release).toHaveBeenCalledTimes(1);
    }));

    it('not while the server doesn\'t answer', fakeAsync(() => {
      api.getBattle.and.returnValue(throwError(() => ({status: 500})));
      page.ionViewWillEnter();
      expect(deathService.hold).toHaveBeenCalledTimes(1);
      expect(release).toHaveBeenCalledTimes(1);

      api.getBattle.and.returnValue(of(new Battle(battleData())));
      page.story.retry();
      expect(deathService.hold).toHaveBeenCalledTimes(2);
      tick(TAP_GUARD_MS);
      page.story.play(page.story.battle!.availableActions[0]);
      expect(deathService.hold).toHaveBeenCalledTimes(2);
      tick(TIMEOUT_MS);
      expect(page.story.state).toBe('failed');
      expect(release).toHaveBeenCalledTimes(2);
      page.story.retry();
      expect(deathService.hold).toHaveBeenCalledTimes(3);
      page.ngOnDestroy();
      expect(release).toHaveBeenCalledTimes(3);
    }));
  });

  describe('leaving', () => {
    it('is refused during the battle, in every state, and changes nothing', fakeAsync(() => {
      open();
      expect(userService.battle).toEqual({id: 1, opponentType: 'monsterSpawn', opponentId: 'o', opponentName: 'Fire Snake', opponentIcon: null});
      expect(page.leave()).toBeFalse();
      expect(page.story.state).toBe('choosing');
      expect(userService.refresh).toHaveBeenCalledOnceWith({joinInFlight: true});

      click('Unarmed Strike');
      expect(page.leave()).toBeFalse();
      expect(page.story.state).toBe('waiting');
      answerAndTell();
      expect(page.leave()).toBeFalse();
      expect(page.story.state).toBe('telling');
      page.ngOnDestroy();
    }));

    it('is refused without an answer from the server', fakeAsync(() => {
      userService.battle = {id: 1};
      api.getBattle.and.returnValue(throwError(() => ({status: 500})));
      page.ionViewWillEnter();
      expect(page.story.state).toBe('failed');
      expect(page.leave()).toBeFalse();
      page.ngOnDestroy();
    }));

    it('is possible from the moment the last turn has been played', fakeAsync(() => {
      open();
      click('Unarmed Strike');
      answer.next(new BattleTurnResult({...turnData(), battle: battleData({status: 'completed', endReason: 'won'})}));
      expect(page.story.state).toBe('telling');
      expect(userService.battleEnded).toHaveBeenCalledWith(1);
      expect(page.leave()).toBeTrue();
      page.ngOnDestroy();
    }));

    it('is possible from a battle of before, also during another one', fakeAsync(() => {
      userService.battle = {id: 2};
      userService.battleEnded.and.stub();
      open({status: 'completed', endReason: 'won'});
      expect(page.leave()).toBeTrue();
      page.ngOnDestroy();
    }));

    [[404, true], [403, false]].forEach(([status, notFound]) => {
      it(`is possible when the battle can't be opened (${status})`, fakeAsync(() => {
        userService.battle = {id: 1};
        api.getBattle.and.returnValue(throwError(() => ({status})));
        page.ionViewWillEnter();
        expect(userService.battleEnded).toHaveBeenCalledWith(1, notFound);
        expect(page.leave()).toBeTrue();
        page.ngOnDestroy();
        discardPeriodicTasks();
        flush();
      }));
    });

    it('closes the log instead', fakeAsync(() => {
      const modal = {present: async () => {}, onDidDismiss: () => new Promise(() => {}), remove: () => {}};
      modalService.new.and.resolveTo(modal as any);
      open();
      void page.openLog();
      flushMicrotasks();
      expect(page.leave()).toBeFalse();
      expect(modalService.dismiss).toHaveBeenCalledTimes(1);
      expect(userService.refresh).not.toHaveBeenCalled();
      page.ngOnDestroy();
    }));

    it('shows the ending once the server says that the battle is over', fakeAsync(() => {
      open();
      updates.next('received'); // Still in it
      expect(api.getBattle).toHaveBeenCalledTimes(1);

      api.getBattle.and.returnValue(of(new Battle(battleData({status: 'completed', endReason: 'fled'}))));
      userService.battle = null;
      updates.next('received');
      expect(page.endingKind).toBe('fled');
      expect(page.leave()).toBeTrue();
      page.ngOnDestroy();
      flush();
    }));
  });

  describe('abandoning a battle without an answer', () => {
    function fail() {
      userService.battle = {id: 1, opponentType: 'monsterSpawn', opponentId: 'o', opponentName: 'Fire Snake'};
      api.getBattle.and.returnValue(throwError(() => ({status: 500})));
      page.ionViewWillEnter();
      fixture.detectChanges();
    }

    it('asks first, and leads to the map once the server says it is over', fakeAsync(() => {
      const result = new Subject<any>();
      api.abandonBattle.and.returnValue(result);
      fail();
      click('Abandon battle');
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).toContain('The Fire Snake stays on the map.');
      expect(api.getBattle).toHaveBeenCalledTimes(1); // The box behind the button would have tried again
      expect(api.abandonBattle).not.toHaveBeenCalled();
      click('Abandon battle');
      expect(api.abandonBattle).toHaveBeenCalledOnceWith(1);
      expect(page.leave()).toBeFalse();
      expect(router.navigate).not.toHaveBeenCalled();

      result.next({ended: true, endReason: 'fled'});
      expect(userService.battleEnded).toHaveBeenCalledWith(1, undefined);
      expect(router.navigate).toHaveBeenCalledOnceWith(['/home']);
      expect(page.leave()).toBeTrue();
      page.ionViewWillLeave();
      expect(page.abandoning).toBeTruthy(); // While the page slides away
      page.ionViewDidLeave();
      expect(fixture.nativeElement.querySelector('app-abandon-battle')).toBeNull();
      page.ngOnDestroy();
      flush();
    }));

    it('goes back to the battle with Back, or to keep fighting', fakeAsync(() => {
      fail();
      [() => page.leave(), () => click('Keep fighting')].forEach(goBack => {
        click('Abandon battle');
        fixture.detectChanges();
        expect(page.abandoning).toBeTruthy();
        goBack();
        fixture.detectChanges();
        expect(page.abandoning).toBeNull();
      });
      expect(page.leave()).toBeFalse();
      page.ngOnDestroy();
      flush();
    }));

    it('tells how the battle ended if it was over already', fakeAsync(() => {
      api.abandonBattle.and.returnValue(of({ended: true, endReason: 'won'}));
      fail();
      click('Abandon battle');
      fixture.detectChanges();
      api.getBattle.and.returnValue(of(new Battle(battleData({status: 'completed', endReason: 'won'}))));
      click('Abandon battle');
      fixture.detectChanges();
      expect(page.endingKind).toBe('won');
      expect(router.navigate).not.toHaveBeenCalled();
      page.ngOnDestroy();
      flush();
    }));

    it('is not offered for a battle that the player is not in', fakeAsync(() => {
      fail();
      userService.battle = null;
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).toContain('Try again');
      expect(fixture.nativeElement.textContent).not.toContain('Abandon battle');
      page.ngOnDestroy();
      flush();
    }));
  });
});
