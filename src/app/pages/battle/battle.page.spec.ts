import {CUSTOM_ELEMENTS_SCHEMA} from "@angular/core";
import {ComponentFixture, fakeAsync, flushMicrotasks, TestBed, tick} from '@angular/core/testing';
import {ActivatedRoute, Router} from "@angular/router";
import {of, Subject, throwError} from "rxjs";
import {Battle, BattleTurnResult} from "../../models/battle";
import {ApiService} from "../../services/api.service";
import {DeathService} from "../../services/death.service";
import {ModalService} from "../../services/modal.service";
import {UserService} from "../../services/user.service";
import {BattleLogModalComponent} from "./battle-log-modal/battle-log-modal.component";
import {BattleStatsComponent} from "./battle-stats/battle-stats.component";
import {EVENT_MS, SLOW_AFTER_MS, TAP_GUARD_MS, TIMEOUT_MS} from "./battle-story";
import {battleData, bleeding, death, poison, turnData} from "./battle-test-data";
import {BattlePage, DEATH_DIALOG_DELAY_MS} from './battle.page';

describe('BattlePage', () => {
  let fixture: ComponentFixture<BattlePage>;
  let page: BattlePage;
  let answer: Subject<BattleTurnResult>;
  let api: jasmine.SpyObj<ApiService>;
  let router: jasmine.SpyObj<Router>;
  let userService: jasmine.SpyObj<UserService>;
  let modalService: jasmine.SpyObj<ModalService>;
  let deathService: jasmine.SpyObj<DeathService>;
  let release: jasmine.Spy;
  let reducedMotion: boolean;

  beforeEach(() => {
    answer = new Subject();
    reducedMotion = false;
    spyOnProperty(document, 'hidden').and.returnValue(false);
    spyOn(window, 'matchMedia').and.callFake(() => ({matches: reducedMotion}) as MediaQueryList);
    api = jasmine.createSpyObj('ApiService', ['getBattle', 'submitBattleAction']);
    api.submitBattleAction.and.returnValue(answer);
    router = jasmine.createSpyObj('Router', ['navigate']);
    userService = jasmine.createSpyObj('UserService', ['refresh']);
    modalService = jasmine.createSpyObj('ModalService', ['new', 'dismiss']);
    release = jasmine.createSpy();
    deathService = jasmine.createSpyObj('DeathService', {hold: release});
    TestBed.configureTestingModule({
      declarations: [BattlePage, BattleStatsComponent],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
      providers: [
        {provide: ApiService, useValue: api},
        {provide: Router, useValue: router},
        {provide: UserService, useValue: userService},
        {provide: ModalService, useValue: modalService},
        {provide: DeathService, useValue: deathService},
        {provide: ActivatedRoute, useValue: {snapshot: {paramMap: new Map([['id', 'battle-1']])}}},
      ],
    });
    fixture = TestBed.createComponent(BattlePage);
    page = fixture.componentInstance;
  });

  const element = (): HTMLElement => fixture.nativeElement;
  const all = (selector: string) => Array.from(element().querySelectorAll<HTMLElement>(selector));
  const text = (selector: string) => element().querySelector(selector)?.textContent?.replace(/\s+/g, ' ').trim();
  const button = (label: string) => all('button').find(({textContent}) => textContent!.trim().startsWith(label)) as HTMLButtonElement;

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

  it('shows both fighters, the turn and the moves', fakeAsync(() => {
    open({opponent: {...battleData().opponent, conditions: [poison, bleeding, {key: 'x', name: 'Forever', stacks: 1, turnsLeft: null}]}});
    expect(api.getBattle).toHaveBeenCalledOnceWith('battle-1');
    expect(text('h1')).toBe('Turn 3');
    expect(text('.opponent h2')).toBe('Fire Snake');
    expect(text('.opponent .numbers')).toBe('Level 5 49 / 100'.replace('5 ', '5'));
    expect(all('.opponent li').map(li => li.textContent!.replace(/\s+/g, ' ').trim()))
      .toEqual(['Poisoned ×23 turns', 'Bleeding 1 turn', 'Forever']);
    expect(all('.move .name').map(name => name.textContent)).toEqual(['Unarmed Strike', 'Health Potion']);
    expect(text('.move .description')).toBe('A plain punch');
    const bar = element().querySelector('.player [role=progressbar]')!;
    expect(['aria-valuenow', 'aria-valuemax', 'aria-label'].map(name => bar.getAttribute(name))).toEqual(['62', '100', 'HP of Alice']);
    expect(element().querySelector<HTMLElement>('.player .fill')!.style.width).toBe('62%');
    expect((element().querySelector('.opponent .picture ion-icon') as any).src).toBe('/assets/icon/monster/fire-snake.svg');
    page.ngOnDestroy();
  }));

  it('replaces the moves by the story, and brings them back', fakeAsync(() => {
    open();
    click('Unarmed Strike');
    expect(all('.move').length).toBe(0);
    expect(button('Flee').disabled).toBeTrue();
    expect(text('[role=status]')).toBe('You use Unarmed Strike');
    expect(all('.dots i').length).toBe(3);
    tick(SLOW_AFTER_MS);
    fixture.detectChanges();
    expect(text('[role=status]')).toContain('This is taking longer than usual.');

    answer.next(new BattleTurnResult(turnData()));
    fixture.detectChanges();
    expect(text('[role=status]')).toBe('One.');
    expect(text('.hints')).toBe('1 of 3Tap to skip ahead');
    expect(element().querySelector<HTMLElement>('.opponent .fill')!.style.width).toBe('40%');

    const progress = element().querySelector('.progress .fill');
    tick(TAP_GUARD_MS);
    click('Tap to skip ahead'); // One event, though the box around it listens too
    expect(text('.hints span')).toBe('2 of 3');
    expect(element().querySelector('.progress .fill')).not.toBe(progress); // Starts again
    element().querySelector<HTMLElement>('.area')!.click();
    fixture.detectChanges();
    expect(text('.hints span')).toBe('3 of 3');
    tick(EVENT_MS);
    fixture.detectChanges();
    expect(all('.move').length).toBe(2);
    expect(text('h1')).toBe('Turn 4');
    page.ngOnDestroy();
  }));

  it('shows the player alone when the opponent is gone', fakeAsync(() => {
    open({opponent: null, status: 'abandoned', endReason: 'abandoned'});
    expect(element().querySelector('.opponent')).toBeNull();
    expect(text('.player h2')).toBe('Alice');
    expect(text('[role=status]')).toBe('The battle is over.');
    page.ngOnDestroy();
  }));

  it('has no progress bar with reduced motion', fakeAsync(() => {
    reducedMotion = true;
    open();
    click('Unarmed Strike');
    answer.next(new BattleTurnResult(turnData()));
    fixture.detectChanges();
    expect(text('.hints')).toBe('1 of 3Tap to go on');
    expect(element().querySelector('.progress .track')).toBeNull();
    page.ngOnDestroy();
  }));

  it('offers to try again without an answer', fakeAsync(() => {
    open();
    click('Health Potion');
    tick(TIMEOUT_MS);
    fixture.detectChanges();
    expect(text('[role=status]')).toBe('No answer from the server Your fight is safe. Check your connection and try again.'.replace('server ', 'server'));
    click('Try again');
    const calls = api.submitBattleAction.calls.allArgs();
    expect(calls.length).toBe(2);
    expect(calls[1]).toEqual(calls[0]);
    page.ngOnDestroy();
  }));

  it('leads back to the map when it is over, and refreshes the user on leaving', fakeAsync(() => {
    open({status: 'completed', endReason: 'won', opponent: {...battleData().opponent, hp: 0}});
    expect(text('[role=status]')).toBe('You won.');
    expect(all('.defeated').length).toBe(1);
    expect(all('.move').length).toBe(0);
    click('Back to the map');
    expect(router.navigate).toHaveBeenCalledOnceWith(['/home']);
    expect(userService.refresh).not.toHaveBeenCalled();
    page.ionViewWillLeave();
    expect(userService.refresh).toHaveBeenCalledTimes(1);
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
      answer.next(new BattleTurnResult(turnData()));
      tick(1_000);
      click('Log');
      click('Log');
      expect(modalService.new).toHaveBeenCalledTimes(1);
      const options = modalService.new.calls.first().args[0];
      expect(options.component).toBe(BattleLogModalComponent);
      expect(options.componentProps!['log']).toEqual([{turn: 2, lines: ['Earlier.']}, {turn: 3, lines: ['One.']}]);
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

  describe('holds back the death dialog', () => {
    const lost = {status: 'completed', endReason: 'lost', death};

    it('until the end has been read, and asks for the user', fakeAsync(() => {
      open(lost);
      expect(text('[role=status]')).toBe('You were defeated.');
      expect(userService.refresh).toHaveBeenCalledTimes(1);
      expect(deathService.hold).toHaveBeenCalledTimes(1);
      tick(DEATH_DIALOG_DELAY_MS - TAP_GUARD_MS - 1);
      expect(release).not.toHaveBeenCalled();
      tick(1);
      expect(release).toHaveBeenCalledTimes(1);
      page.ionViewWillLeave();
      expect(release).toHaveBeenCalledTimes(1);
    }));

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

    it('not for long when this battle killed nobody', fakeAsync(() => {
      open({status: 'completed', endReason: 'won'});
      tick(DEATH_DIALOG_DELAY_MS);
      expect(userService.refresh).not.toHaveBeenCalled();
      expect(release).toHaveBeenCalledTimes(1);
      page.ngOnDestroy();
    }));
  });
});
