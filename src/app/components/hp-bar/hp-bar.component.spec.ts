import {CUSTOM_ELEMENTS_SCHEMA} from "@angular/core";
import {ComponentFixture, fakeAsync, TestBed, tick} from '@angular/core/testing';
import {ActiveCondition, Hp} from "../../models/user";
import {ConditionDisplay} from "../../services/device-settings.service";
import {HpBarComponent} from './hp-bar.component';

describe('HpBarComponent', () => {
  let fixture: ComponentFixture<HpBarComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({declarations: [HpBarComponent], schemas: [CUSTOM_ELEMENTS_SCHEMA]});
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

  describe('conditions', () => {
    const poison = {key: 'poison', name: 'Poisoned', harmful: true, damageType: 'poison', stacks: 2, expiresInSeconds: 24, blocksRegeneration: false};
    const bleeding = {key: 'bleeding', name: 'Bleeding', harmful: true, damageType: 'bleeding', stacks: 1, expiresInSeconds: 190, blocksRegeneration: true};

    // Ionic's css hides the body until Ionic has loaded, and then nothing has a size
    const page = document.documentElement;
    const hydrated = page.classList.contains('hydrated');
    beforeEach(() => page.classList.add('hydrated'));
    afterEach(() => page.classList.toggle('hydrated', hydrated));

    function showWith(conditions: ActiveCondition[] | undefined, display?: ConditionDisplay, detailed = false) {
      fixture.componentRef.setInput('conditions', conditions);
      fixture.componentRef.setInput('conditionsReceivedAt', Date.now());
      if (display) fixture.componentRef.setInput('conditionDisplay', display);
      show({}, detailed);
    }

    const chips = () => Array.from(element().querySelectorAll('.chips li'))
      .map(chip => Array.from(chip.querySelectorAll('span')).map(span => span.textContent));
    const labels = () => Array.from(element().querySelectorAll('.icons [role=img]')).map(icon => icon.getAttribute('aria-label'));
    const notHealing = () => element().querySelector('.not-healing')?.textContent;
    const height = () => element().querySelector<HTMLElement>('.bar')!.offsetHeight;

    it('are chips below the bar by default', () => {
      showWith([poison, bleeding]);
      expect(chips()).toEqual([['Poisoned', '×2', '24 s'], ['Bleeding', '4 min']]);
      expect(labels()).toEqual([]);
      expect(notHealing()).toBeUndefined();
      expect(height()).toBe(14);
    });

    it('take no space below the bar, and let touches through to the map', () => {
      showWith([]);
      expect(element().querySelector('.chips')).toBeNull();
      showWith(undefined);
      expect(element().querySelector('.chips')).toBeNull();
      const heightWithout = element().offsetHeight;
      showWith([poison]);
      expect(heightWithout).toBe(14);
      expect(element().offsetHeight).toBe(heightWithout);
      expect(getComputedStyle(element().querySelector('.chips li')!).pointerEvents).toBe('none');
    });

    it('count down and disappear at zero without a new response', fakeAsync(() => {
      showWith([{...poison, expiresInSeconds: 2}, bleeding]);
      tick(1_000);
      expect(chips()).toEqual([['Poisoned', '×2', '1 s'], ['Bleeding', '4 min']]);
      tick(1_000);
      expect(chips()).toEqual([['Bleeding', '4 min']]);
      fixture.destroy();
    }));

    it('are labelled icons inside the bar, beside the progressbar', () => {
      showWith([poison, bleeding], 'inside');
      expect(labels()).toEqual(['Poisoned', 'Bleeding']);
      expect(bar()!.querySelector('[role=img]')).toBeNull();
      expect(chips()).toEqual([]);
      expect(element().querySelector('.numbers')!.textContent).toBe('72 / 100');
      expect(text()).not.toContain('Poisoned');
    });

    it('have the color of their damage type, white without one, on a dark disc inside the bar', () => {
      const color = (selector: string) => Array.from(element().querySelectorAll(selector)).map(shown => getComputedStyle(shown).color);
      const conditions = [poison, bleeding, {...poison, key: 'stun', damageType: null}];
      const colors = ['rgb(123, 219, 44)', 'rgb(255, 85, 85)', 'rgb(255, 255, 255)'];
      showWith(conditions);
      expect(color('.chips li')).toEqual(colors);
      expect(color('.chips .time-left')).toEqual(Array(3).fill('rgb(166, 166, 166)'));
      showWith(conditions, 'inside');
      expect(color('.icon')).toEqual(colors);
      expect(getComputedStyle(element().querySelector('.icon')!).backgroundColor).toBe('rgb(30, 30, 30)');
    });

    it('say "Not healing" inside the bar only while one blocks regeneration', fakeAsync(() => {
      showWith([poison], 'inside');
      expect(notHealing()).toBeUndefined();
      showWith([poison, {...bleeding, expiresInSeconds: 1}], 'inside');
      expect(notHealing()).toBe('Not healing');
      tick(1_000);
      expect(notHealing()).toBeUndefined();
      fixture.destroy();
    }));

    it('keep the bar the same height inside, with and without them', () => {
      showWith([poison], 'inside');
      expect(height()).toBe(20);
      showWith([], 'inside');
      expect(height()).toBe(20);
    });

    it('show how many icons do not fit', () => {
      element().style.width = '200px';
      showWith(['a', 'b', 'c', 'd', 'e'].map(key => ({...poison, key, name: key.toUpperCase()})), 'inside');
      expect(labels().length).toBe(2); // One icon and the "+4"
      const more = element().querySelector('.more')!;
      expect(more.textContent).toBe(`+${more.getAttribute('aria-label')!.split(', ').length}`);
      expect(labels().join(', ')).toBe('A, B, C, D, E');
    });

    it('switch place right away when the setting changes', () => {
      showWith([poison]);
      expect(chips().length).toBe(1);
      fixture.componentRef.setInput('conditionDisplay', 'inside');
      fixture.detectChanges();
      expect(chips().length).toBe(0);
      expect(labels()).toEqual(['Poisoned']);
    });

    it('are not on the character sheet', () => {
      showWith([poison, bleeding], undefined, true);
      expect(text()).not.toContain('Poisoned');
      expect(height()).toBe(12);
      showWith([poison, bleeding], 'inside', true);
      expect(labels()).toEqual([]);
    });
  });

  it('stops its timer when destroyed', fakeAsync(() => {
    show({});
    fixture.destroy(); // fakeAsync fails if a timer is left
  }));
});
