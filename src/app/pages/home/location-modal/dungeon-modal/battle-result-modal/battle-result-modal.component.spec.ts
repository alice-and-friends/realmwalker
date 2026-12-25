import {CUSTOM_ELEMENTS_SCHEMA} from "@angular/core";
import {ComponentFixture, TestBed} from "@angular/core/testing";
import {HttpErrorResponse} from "@angular/common/http";
import {Subject} from "rxjs";
import {Death, User} from "../../../../../models/user";
import {deathResult} from "../../../../../services/death.service";
import {ModalService} from "../../../../../services/modal.service";
import {UserService} from "../../../../../services/user.service";
import {BattleResultModalComponent} from "./battle-result-modal.component";

const death: Death = {
  xpLost: 1234,
  levelBefore: 5,
  levelAfter: 4,
  itemsLost: [{name: 'Torch', quantity: 1}, {name: 'Health Potion', quantity: 2}],
  amuletUsed: null,
  diedAt: '2026-12-25T02:00:00Z',
};

describe('BattleResultModalComponent for a death', () => {
  let fixture: ComponentFixture<BattleResultModalComponent>;
  let answers: Subject<User>[];
  let userService: any;

  beforeEach(() => {
    answers = [];
    userService = {
      respawn: jasmine.createSpy().and.callFake(() => {
        answers.push(new Subject());
        return answers[answers.length - 1];
      }),
      refresh: jasmine.createSpy(),
    };
    TestBed.configureTestingModule({
      declarations: [BattleResultModalComponent],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
      providers: [{provide: UserService, useValue: userService}, {provide: ModalService, useValue: {}}],
    });
    fixture = TestBed.createComponent(BattleResultModalComponent);
    spyOn(console, 'error');
  });

  const text = () => fixture.nativeElement.textContent.replace(/\s+/g, ' ');
  const ok = () => fixture.nativeElement.querySelector('ion-button');

  function show(value: Death | null | undefined) {
    fixture.componentInstance.data = deathResult(value);
    fixture.detectChanges();
    fixture.componentInstance.ionViewDidEnter();
  }

  function tapOk() {
    ok().click();
    fixture.detectChanges();
  }

  it('shows what the death cost', () => {
    show(death);
    fixture.detectChanges(); // Rendering again changes nothing
    expect(text()).toContain('You are dead.');
    expect(text()).toContain('You were not wearing an amulet of life.');
    expect(text()).toContain('You lost 1,234 xp.');
    expect(text()).toContain('You were demoted to level 4.');
    expect(text()).toContain('You lost Torch, and 2 × Health Potion.');
    expect(text()).not.toContain('used up');
  });

  it('leaves out what the death didn\'t cost', () => {
    show({...death, xpLost: 0, levelAfter: 5, itemsLost: [], amuletUsed: 'Amulet of Life'});
    expect(text()).toContain('Your amulet of life was used up.');
    expect(text()).not.toContain('not wearing');
    expect(text()).not.toContain('You lost');
    expect(text()).not.toContain('demoted');
  });

  it('works without knowing what the death cost', () => {
    [null, undefined].forEach(value => {
      show(value);
      expect(text()).toContain('You are dead.');
      expect(text()).not.toContain('You lost');
      expect(text()).not.toContain('amulet');
    });
  });

  it('respawns once, and waits for the answer', () => {
    show(death);
    tapOk();
    fixture.componentInstance.respawn();
    expect(userService.respawn).toHaveBeenCalledTimes(1);
    expect(ok().disabled).toBeTrue();
  });

  it('ignores a tap while it slides in', () => {
    fixture.componentInstance.data = deathResult(death);
    fixture.detectChanges();
    tapOk();
    expect(userService.respawn).not.toHaveBeenCalled();
  });

  it('can be tried again after a failure', () => {
    show(death);
    tapOk();
    answers[0].error(new HttpErrorResponse({status: 0}));
    fixture.detectChanges();
    expect(text()).toContain('That didn\'t work. Try again.');
    expect(ok().disabled).toBeFalse();
    expect(userService.refresh).not.toHaveBeenCalled();

    tapOk();
    expect(userService.respawn).toHaveBeenCalledTimes(2);
    expect(text()).not.toContain('That didn\'t work.');
  });

  it('asks for the user again when the server says they are in a battle', () => {
    show(death);
    tapOk();
    answers[0].error(new HttpErrorResponse({status: 409, error: {error: 'in_battle'}}));
    expect(userService.refresh).toHaveBeenCalledTimes(1);
  });
});
