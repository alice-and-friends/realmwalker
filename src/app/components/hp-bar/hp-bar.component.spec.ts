import {ComponentFixture, fakeAsync, TestBed, tick} from '@angular/core/testing';
import {Hp} from "../../models/user";
import {HpBarComponent} from './hp-bar.component';

describe('HpBarComponent', () => {
  let fixture: ComponentFixture<HpBarComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({declarations: [HpBarComponent]});
    fixture = TestBed.createComponent(HpBarComponent);
  });

  function show(hp: Partial<Hp> | undefined, detailed = false) {
    fixture.componentRef.setInput('hp', hp && {
      current: 72, max: 100, regenPerHour: 600, progress: 0, nextChangeInSeconds: null, ...hp,
    });
    fixture.componentRef.setInput('anchoredAt', Date.now());
    fixture.componentRef.setInput('detailed', detailed);
    fixture.detectChanges();
  }

  const element = (): HTMLElement => fixture.nativeElement;
  const bar = () => element().querySelector('[role=progressbar]');
  const text = () => element().textContent!.trim();

  it('is hidden when the server sends no hp', () => {
    show(undefined);
    expect(bar()).toBeNull();
    expect(text()).toBe('');
  });

  it('shows the numbers in the compact bar, and describes itself', () => {
    show({});
    expect(text()).toBe('72 / 100');
    expect(bar()!.getAttribute('aria-valuenow')).toBe('72');
    expect(bar()!.getAttribute('aria-valuemax')).toBe('100');
    expect(element().querySelector<HTMLElement>('.fill')!.style.width).toBe('72%');
  });

  it('gains a point within a second of when it is due', fakeAsync(() => {
    show({});
    tick(5_000);
    expect(text()).toBe('72 / 100');
    tick(1_000);
    expect(text()).toBe('73 / 100');
    expect(bar()!.getAttribute('aria-valuenow')).toBe('73');
    fixture.destroy();
  }));

  it('counts down in the detailed variant', fakeAsync(() => {
    show({}, true);
    tick(2_000);
    expect(text()).toBe('72 / 100 HPNext HP in 0:04 · full in 2 min 46 s');
    fixture.destroy();
  }));

  it('shows only the numbers when not regenerating or full', () => {
    show({regenPerHour: 0}, true);
    expect(text()).toBe('72 / 100 HP');
    show({current: 100, regenPerHour: 0}, true);
    expect(text()).toBe('100 / 100 HP');
  });

  it('shows the server value after a refresh', fakeAsync(() => {
    show({});
    tick(12_000);
    expect(text()).toBe('74 / 100');
    show({current: 40});
    expect(text()).toBe('40 / 100');
    fixture.destroy();
  }));

  it('stops its timer when destroyed', fakeAsync(() => {
    show({});
    fixture.destroy(); // fakeAsync fails if a timer is left
  }));
});
