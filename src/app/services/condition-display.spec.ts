import {ActiveCondition} from "../models/user";
import {formatTimeLeft, iconsThatFit, visibleConditions} from "./condition-display";

function condition(values: Partial<ActiveCondition> = {}): ActiveCondition {
  return {key: 'poison', name: 'Poisoned', harmful: true, damageType: 'poison', stacks: 1, expiresInSeconds: 40, blocksRegeneration: false, ...values};
}

describe('condition display', () => {
  it('formats the time left, rounded up', () => {
    expect([0.2, 24, 58.5, 59.5, 60, 61, 120, 190].map(formatTimeLeft))
      .toEqual(['1 s', '24 s', '59 s', '1 min', '1 min', '2 min', '2 min', '4 min']);
  });

  it('tolerates an API without conditions', () => {
    expect(visibleConditions(undefined, 0)).toEqual([]);
  });

  it('shows stacks only above 1', () => {
    expect(visibleConditions([condition(), condition({stacks: 2})], 0).map(({stacks}) => stacks)).toEqual([null, '×2']);
  });

  it('counts down from when the response arrived, and drops a condition at zero', () => {
    const conditions = [condition(), condition({key: 'bleeding', expiresInSeconds: 90})];
    expect(visibleConditions(conditions, 16_000).map(({timeLeft}) => timeLeft)).toEqual(['24 s', '2 min']);
    expect(visibleConditions(conditions, 40_000).map(({key}) => key)).toEqual(['bleeding']);
    expect(visibleConditions(conditions, -5_000).length).toBe(2);
  });

  it('keeps a condition without time left: permanent, or paused in battle', () => {
    const [shown] = visibleConditions([condition({expiresInSeconds: null})], 3_600_000);
    expect(shown.timeLeft).toBeNull();
  });

  it('says paused in place of the time during a battle, also for a condition without time', () => {
    const shown = visibleConditions([condition(), condition({expiresInSeconds: null})], 0, true);
    expect(shown.map(({timeLeft}) => timeLeft)).toEqual(['paused', 'paused']);
  });

  it('has an icon for every known type, and a generic one for others', () => {
    const icons = ['poison', 'bleeding', 'regeneration', 'new_type', 'constructor']
      .map(key => visibleConditions([condition({key})], 0)[0].icon);
    expect(new Set(icons.slice(0, 4)).size).toBe(4);
    expect(icons[3]).toContain('unknown');
    expect(icons[4]).toBe(icons[3]);
  });

  it('shows an unknown type by the name the API sends', () => {
    const [shown] = visibleConditions([condition({key: 'new_type', name: 'New type', stacks: 3})], 0);
    expect(shown).toEqual(jasmine.objectContaining({name: 'New type', stacks: '×3', timeLeft: '40 s'}));
  });

  it('gives one place to the count when not all icons fit', () => {
    expect(iconsThatFit(5, 390)).toBe(5); // 6 places
    expect(iconsThatFit(6, 390)).toBe(6);
    expect(iconsThatFit(7, 390)).toBe(5);
    expect(iconsThatFit(1, 100)).toBe(1);
    expect(iconsThatFit(4, 100)).toBe(0);
  });
});
