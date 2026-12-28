import {ComponentFixture, fakeAsync, TestBed, tick} from '@angular/core/testing';
import {Platform} from "@ionic/angular/lazy";
import {Subject, Subscription} from "rxjs";
import {buttonColors, DARK_MODE, lightMode} from "../../../../theme/light-mode.testing";
import {ActiveBattle} from "../../../models/user";
import {AbandonedBattle, ApiService} from "../../../services/api.service";
import {EndingModule} from "../ending.module";
import {ABANDON_TIMEOUT_MS, AbandonBattleComponent} from "./abandon-battle.component";

describe('AbandonBattleComponent', () => {
  let fixture: ComponentFixture<AbandonBattleComponent>;
  let answers: Subject<AbandonedBattle>[];
  let backButton: () => void;
  let over: jasmine.Spy;
  let keepFighting: jasmine.Spy;
  const abandonBattle = jasmine.createSpy('abandonBattle');

  function show(battle: Partial<ActiveBattle> = {}) {
    answers = [];
    abandonBattle.calls.reset();
    abandonBattle.and.callFake(() => answers[answers.push(new Subject()) - 1]);
    TestBed.configureTestingModule({
      imports: [EndingModule],
      providers: [
        {provide: ApiService, useValue: {abandonBattle}},
        {provide: Platform, useValue: {backButton: {subscribeWithPriority: (_: number, callback: () => void) => {
          backButton = callback;
          return new Subscription();
        }}}},
      ],
    });
    fixture = TestBed.createComponent(AbandonBattleComponent);
    fixture.componentRef.setInput('battle', {id: 7, opponentType: 'dungeon', opponentId: 'd', opponentName: 'Iron Boar', ...battle});
    fixture.componentInstance.over.subscribe(over = jasmine.createSpy('over'));
    fixture.componentInstance.keepFighting.subscribe(keepFighting = jasmine.createSpy('keepFighting'));
    fixture.detectChanges();
  }

  const text = () => fixture.nativeElement.textContent as string;
  function click(index: number) {
    fixture.nativeElement.querySelectorAll('app-button')[index].click();
    fixture.detectChanges();
  }

  it('says what it costs, and where a monster stays', () => {
    show();
    expect(text()).toContain('This counts as fleeing. You keep your current HP and conditions, and get no xp or loot.');
    expect(text()).toContain('The Iron Boar stays on the map.');
    TestBed.resetTestingModule();
    show({opponentType: 'user', opponentName: 'Alice'});
    expect(text()).not.toContain('stays on the map');
  });

  it('makes staying in the battle the main button, and shows which one is busy', () => {
    show();
    const looks = () => [...fixture.nativeElement.querySelectorAll('app-button ion-button')]
      .map((button: any) => [button.textContent.trim(), button.fill, !!button.disabled, !!button.querySelector('ion-spinner')]);
    expect(looks()).toEqual([['Keep fighting', 'solid', false, false], ['Abandon battle', 'outline', false, false]]);
    click(1);
    expect(looks()).toEqual([['Keep fighting', 'solid', true, false], ['Leaving the battle', 'outline', true, true]]);
  });

  it('has the buttons of dark mode in light mode too, as its page is always dark', () => {
    show();
    const end = lightMode();
    expect(buttonColors(fixture.nativeElement.querySelector('app-button'))).toEqual(DARK_MODE);
    end();
  });

  it('believes only the server, and can try again', fakeAsync(() => {
    show();
    const attempts: (() => void)[] = [
      () => answers[0].error({status: 500}),
      () => answers[1].error({status: 422}),
      () => answers[2].next({ended: false, endReason: null}),
      () => tick(ABANDON_TIMEOUT_MS),
    ];
    attempts.forEach(fail => {
      click(1);
      expect(text()).toContain('Leaving the battle');
      expect(text()).not.toContain('That didn\'t work');
      backButton(); // Too late
      fail();
      fixture.detectChanges();
      expect(text()).toContain('That didn\'t work');
    });
    expect(over).not.toHaveBeenCalled();
    expect(keepFighting).not.toHaveBeenCalled();
    click(1);
    answers[4].next({ended: true, endReason: 'fled'});
    expect(over).toHaveBeenCalledOnceWith({ended: true, endReason: 'fled'});
  }));

  it('is over when there is no such battle', () => {
    show();
    click(1);
    answers[0].error({status: 404});
    expect(over).toHaveBeenCalledOnceWith({ended: true, endReason: null, notFound: true});
  });

  it('keeps fighting, with the button or Back', () => {
    show();
    click(0);
    backButton();
    expect(keepFighting).toHaveBeenCalledTimes(2);
    expect(abandonBattle).not.toHaveBeenCalled();
  });
});
