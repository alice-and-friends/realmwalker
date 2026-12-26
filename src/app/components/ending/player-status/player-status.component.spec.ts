import {CUSTOM_ELEMENTS_SCHEMA} from "@angular/core";
import {ComponentFixture, fakeAsync, TestBed, tick} from '@angular/core/testing';
import {ActiveCondition, Hp} from "../../../models/user";
import {TypedTextModule} from "../../typed-text/typed-text.module";
import {deathWarning} from "./death-warning";
import {PlayerStatusComponent} from './player-status.component';

const hp = (values: Partial<Hp> = {}): Hp => ({current: 9, max: 100, regenPerHour: 0, progress: 0, nextChangeInSeconds: 4, ...values});
const poison: ActiveCondition = {key: 'poison', name: 'Poisoned', harmful: true, damageType: 'poison', stacks: 2, expiresInSeconds: 28, blocksRegeneration: false};
const bleeding: ActiveCondition = {...poison, key: 'bleeding', name: 'Bleeding', damageType: 'bleeding', stacks: 1};
const regeneration: ActiveCondition = {...poison, key: 'regeneration', name: 'Regenerating', damageType: 'healing', harmful: false};

describe('PlayerStatusComponent', () => {
  let fixture: ComponentFixture<PlayerStatusComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({imports: [TypedTextModule], declarations: [PlayerStatusComponent], schemas: [CUSTOM_ELEMENTS_SCHEMA]});
    fixture = TestBed.createComponent(PlayerStatusComponent);
  });

  const text = (selector: string) => fixture.nativeElement.querySelector(selector)?.textContent.replace(/\s+/g, ' ').trim();

  function show(value: Hp, conditions: ActiveCondition[]) {
    fixture.componentRef.setInput('status', {hp: value, anchoredAt: Date.now(), conditions, receivedAt: Date.now()});
    fixture.detectChanges();
  }

  it('counts HP, conditions and the warning in real time', fakeAsync(() => {
    show(hp({regenPerHour: 1_800, diesInSeconds: 12}), [poison]);
    expect(text('.hp')).toBe('9 / 100');
    expect(text('li')).toBe('Poisoned×228 s');
    expect(fixture.nativeElement.querySelector('li').dataset.damageType).toBe('poison');
    const first = 'You are still poisoned. At this rate it kills you in about 12 seconds.';
    expect(text('.warning .shown')).toBe(first);
    expect(text('[role=status]')).toBe(first);

    tick(2_000);
    expect(text('.hp')).toBe('10 / 100');
    expect(text('li')).toBe('Poisoned×226 s');
    expect(text('.warning')).toContain('about 10 seconds.');
    expect(text('[role=status]')).toBe(first); // Read once
    fixture.destroy();
  }));

  it('shows a condition without a warning when it won\'t kill the player, or the server doesn\'t say', fakeAsync(() => {
    [null, undefined].forEach(diesInSeconds => {
      show(hp({diesInSeconds}), [poison]);
      expect(text('li')).toBe('Poisoned×228 s');
      expect(text('.warning')).toBeUndefined();
      expect(text('[role=status]')).toBe('');
    });
    fixture.destroy();
  }));

  describe('its warning', () => {
    const warning = (diesInSeconds: number, conditions: ActiveCondition[], elapsedMs = 0) => deathWarning(hp({diesInSeconds}), conditions, elapsedMs)?.text;

    it('names the harmful conditions', () => {
      expect(warning(5, [poison, regeneration, bleeding]))
        .toBe('You are still poisoned and bleeding. At this rate they kill you in about 5 seconds.');
      expect(warning(5, [])).toBe('At this rate it kills you in about 5 seconds.');
    });

    it('knows the damage types of the names', () => {
      const {text, parts} = deathWarning(hp({diesInSeconds: 5}), [poison, {...bleeding, damageType: null}], 0)!;
      expect(parts!.map(part => part.text).join('')).toBe(text);
      expect(parts!.filter(part => 'damageType' in part)).toEqual([{text: 'poisoned', damageType: 'poison'}, {text: 'bleeding', damageType: null}]);
    });

    it('uses minutes for longer times, and never reaches 0', () => {
      expect(warning(60, [poison])).toContain('about 1 minute.');
      expect(warning(170, [poison])).toContain('about 3 minutes.');
      expect(warning(3, [poison], 10_000)).toContain('about 1 second.');
    });

    it('stops with the player', () => {
      expect(deathWarning(hp({current: 0, diesInSeconds: 0}), [poison], 0)).toBeNull();
    });
  });

  it('counts nothing during a battle', fakeAsync(() => {
    fixture.componentRef.setInput('paused', true);
    show(hp({diesInSeconds: 12}), [{...poison, expiresInSeconds: null}]);
    tick(2_000);
    expect(text('h2')).toBe('You · paused');
    expect(text('li')).toBe('Poisoned×2paused');
    expect(text('.warning')).toBeUndefined();
    fixture.destroy();
  }));
});
