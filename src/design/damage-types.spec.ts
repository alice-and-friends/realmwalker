import {MonsterModalComponent} from '../app/pages/compendium/monster-modal.component';
import {conditionIcon} from '../app/services/condition-display';
import {CONDITION_TYPES, DAMAGE_TYPES} from './damage-types';

// So that the page in Storybook doesn't fall behind the game
describe('The page Damage Types and Conditions', () => {
  const keys = DAMAGE_TYPES.map(({key}) => key);

  const loads = async (icon: string) => {
    const answer = await fetch(icon);
    return answer.ok && (await answer.text()).includes('<svg');
  };

  // From the stylesheet of the app itself (theme/damage-types.scss)
  function coloredTypes(): string[] {
    const selectors = Array.from(document.styleSheets)
      .flatMap(sheet => Array.from(sheet.cssRules))
      .map(rule => (rule as CSSStyleRule).selectorText ?? '');
    return selectors.flatMap(selector => /^\[data-damage-type=["']?([\w-]+)["']?\]$/.exec(selector)?.[1] ?? []);
  }

  it('has every type with a color, and no others', () => {
    expect(coloredTypes().sort()).toEqual([...keys].sort());
  });

  it('says which types have an icon', async () => {
    for (const {key, hasIcon} of DAMAGE_TYPES) {
      const icon = MonsterModalComponent.prototype.damageTypeIcon(key);
      expect(await loads(icon)).withContext(key).toBe(hasIcon);
    }
  });

  it('has conditions with an icon of their own and a type that it lists', async () => {
    const unknown = conditionIcon('not a condition');
    for (const {key, damageType} of CONDITION_TYPES) {
      expect(conditionIcon(key)).withContext(key).not.toBe(unknown);
      expect(await loads(conditionIcon(key))).withContext(key).toBeTrue();
      expect(keys).withContext(key).toContain(damageType);
    }
  });
});
