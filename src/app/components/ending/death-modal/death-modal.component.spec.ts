import {ComponentFixture, TestBed} from "@angular/core/testing";
import {HttpErrorResponse} from "@angular/common/http";
import {Subject} from "rxjs";
import {Death, User} from "../../../models/user";
import {UserService} from "../../../services/user.service";
import {EndingModule} from "../ending.module";
import {DeathModalComponent} from "./death-modal.component";

const death: Death = {
  xpLost: 1234,
  levelBefore: 5,
  levelAfter: 4,
  itemsLost: [{name: 'Snake skin', quantity: 1, text: 'a Snake skin'}, {name: 'Health Potion', quantity: 2, text: '2 Health Potions'}],
  amuletUsed: null,
  diedAt: '2026-12-25T02:00:00Z',
};

describe('DeathModalComponent', () => {
  let fixture: ComponentFixture<DeathModalComponent>;
  let answers: Subject<User>[];
  let userService: any;

  beforeEach(() => {
    answers = [];
    document.documentElement.classList.add('hydrated'); // Ionic hides the page until it has started, and hidden elements get no focus
    userService = {
      respawn: jasmine.createSpy().and.callFake(() => {
        answers.push(new Subject());
        return answers[answers.length - 1];
      }),
      refresh: jasmine.createSpy(),
    };
    TestBed.configureTestingModule({imports: [EndingModule], providers: [{provide: UserService, useValue: userService}]});
    fixture = TestBed.createComponent(DeathModalComponent);
    spyOn(console, 'error');
  });

  const text = () => fixture.nativeElement.textContent.replace(/\s+/g, ' ');
  const button = (): HTMLElement => fixture.nativeElement.querySelector('app-button');
  const lines = () => Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('app-death-losses p')).map(p => p.textContent!);

  function show(value: Death | null | undefined, entered = true) {
    fixture = TestBed.createComponent(DeathModalComponent);
    fixture.componentInstance.death = value;
    fixture.detectChanges();
    if (entered) fixture.componentInstance.ionViewDidEnter();
  }

  function tap() {
    button().click();
    fixture.detectChanges();
  }

  it('shows what the death cost, the amulet first', () => {
    show(death);
    expect(text()).toContain('You are dead.');
    expect(lines()).toEqual([
      'You were not wearing an amulet of life.',
      'You lost 1,234 xp.',
      'You were demoted to level 4.',
      'You lost a Snake skin and 2 Health Potions.',
    ]);
    expect(Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('b')).map(b => b.textContent))
      .toEqual(['1,234 xp', 'level 4', 'a Snake skin', '2 Health Potions']);
    expect(document.activeElement?.textContent).toBe('Defeat');
  });

  it('separates more than two items', () => {
    show({...death, itemsLost: ['A', 'B', 'C'].map(name => ({name, quantity: 1, text: name}))});
    expect(lines()[3]).toBe('You lost A, B, and C.');
  });

  it('knows both amulets', () => {
    show({...death, xpLost: 0, levelAfter: 5, itemsLost: [], amuletUsed: 'Amulet of Life'});
    expect(lines()).toEqual(['Your amulet of life was used up.', 'You lost no xp and no items.']);
    show({...death, itemsLost: [], amuletUsed: 'Amulet of Loss'});
    expect(lines()).toEqual([
      'You were not wearing an amulet of life.',
      'You lost 1,234 xp.',
      'You were demoted to level 4.',
      'Your amulet of loss was used up. You kept your items.',
    ]);
  });

  it('leaves out what the death didn\'t cost', () => {
    show({...death, levelAfter: 5, itemsLost: []});
    expect(lines()).toEqual(['You were not wearing an amulet of life.', 'You lost 1,234 xp.']);
    show({...death, xpLost: 0, levelAfter: 5, itemsLost: []});
    expect(lines()).toEqual(['You were not wearing an amulet of life.', 'You lost no xp and no items.']);
  });

  it('works without knowing what the death cost', () => {
    [null, undefined].forEach(value => {
      show(value);
      expect(text()).toContain('You are dead.');
      expect(lines()).toEqual([]);
      expect(button().textContent).toContain('Respawn');
    });
  });

  it('respawns once, and waits for the answer', () => {
    show(death);
    tap();
    tap();
    expect(userService.respawn).toHaveBeenCalledTimes(1);
    expect(button().querySelector<HTMLIonButtonElement>('ion-button')!.disabled).toBeTrue();
    expect(button().textContent!.trim()).toBe('Respawning');
    expect(document.activeElement?.textContent).toBe('Defeat'); // A disabled button can't keep the focus
    expect(button().querySelector('ion-spinner')).not.toBeNull();
  });

  it('ignores a tap while it appears', () => {
    show(death, false);
    tap();
    expect(userService.respawn).not.toHaveBeenCalled();
  });

  it('can be tried again after a failure', () => {
    show(death);
    tap();
    answers[0].error(new HttpErrorResponse({status: 0}));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role=alert]').textContent).toBe('That didn\'t work. Try again.');
    expect(userService.refresh).not.toHaveBeenCalled();

    tap();
    expect(userService.respawn).toHaveBeenCalledTimes(2);
    expect(text()).not.toContain('That didn\'t work.');
  });

  it('asks for the user again when the server says they are in a battle', () => {
    show(death);
    tap();
    answers[0].error(new HttpErrorResponse({status: 409, error: {error: 'in_battle'}}));
    expect(userService.refresh).toHaveBeenCalledTimes(1);
  });
});
