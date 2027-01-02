import type {Meta, StoryObj} from '@storybook/angular';
import {moduleMetadata} from '@storybook/angular';
import {PlayerStatus} from '../app/components/ending/player-status/player-status.component';
import {wornSword} from '../app/components/item-list/story-items';
import {InventoryItem} from '../app/models/inventory-item';
import {Monster} from '../app/models/monster';
import {TextPart, TypedText} from '../app/models/typed-text';
import {ActiveCondition} from '../app/models/user';
import {MonsterModalComponent} from '../app/pages/compendium/monster-modal.component';
import {conditionIcon} from '../app/services/condition-display';
import {CONDITION_TYPES, ConditionType, DAMAGE_TYPES} from './damage-types';
import {StoryDamageTypesModule} from './story-damage-types';

const meta: Meta = {
  title: 'Design System/Damage Types and Conditions',
  decorators: [moduleMetadata({imports: [StoryDamageTypesModule]})],
  parameters: {layout: 'fullscreen'},
};

export default meta;
type Story = StoryObj;

const NOW = Number.MAX_SAFE_INTEGER; // For "arrived at": the clock of a story stands still
const title = (key: string) => key[0].toUpperCase() + key.slice(1);

// A line as the API sends it, from strings and [text, damage type]
function line(...pieces: (string | [string, string] | TextPart)[]): TypedText {
  const parts = pieces.map(piece => typeof piece === 'string' ? {text: piece} : Array.isArray(piece) ? {text: piece[0], damageType: piece[1]} : piece);
  return {text: parts.map(({text}) => text).join(''), parts};
}

const noun = ({noun: text, damageType}: ConditionType): [string, string] => [text, damageType];
const isNow = ({state, damageType, noun: name}: ConditionType) => state.startsWith('affected by ')
  ? line('You are affected by ', [name, damageType], '.')
  : line('You are ', [state, damageType], '.');

const [poison, bleeding, regeneration] = CONDITION_TYPES;

const active = (type: ConditionType, values: Partial<ActiveCondition> = {}): ActiveCondition => ({
  key: type.key, name: type.name, harmful: type.harmful, damageType: type.damageType, stacks: 1,
  expiresInSeconds: type.seconds, blocksRegeneration: type.blocksRegeneration, ...values,
});
const inBattle = (type: ConditionType, stacks = 1) => ({key: type.key, name: type.name, damageType: type.damageType, stacks, turnsLeft: null});

// Conditions the game doesn't have: one for each type
const madeUp = DAMAGE_TYPES.map(({key}): ActiveCondition => (
  {key: `made-up-${key}`, name: title(key), harmful: true, damageType: key, stacks: 1, expiresInSeconds: 24, blocksRegeneration: false}
));
const withoutType: ActiveCondition = {...madeUp[0], key: 'made-up', name: 'No type', damageType: null};

const phones = (screens: [heading: string, content: string][]) => `
  <div style="display: flex; flex-wrap: wrap; align-items: flex-start; gap: 24px; padding: 24px; color: #fff">
    ${screens.map(([heading, content]) => `
      <section>
        <h3 style="width: 375px; margin: 0 0 12px">${heading}</h3>
        <app-story-screen>${content}</app-story-screen>
      </section>`).join('')}
  </div>`;

const table = (head: string[], rows: string) => `
  <app-story-screen style="width: auto; padding: 16px; overflow-x: auto">
    <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 15px">
      <thead><tr style="color: var(--ion-color-medium); font-size: 13px">${head.map(name => `<th style="padding: 6px 12px 6px 0; font-weight: 400">${name}</th>`).join('')}</tr></thead>
      <tbody>${rows}</tbody>
    </table>
  </app-story-screen>`;
const cell = 'style="padding: 8px 12px 8px 0; border-top: 1px solid #333"';

export const EveryType: Story = {
  name: 'Every type',
  render: () => ({
    props: {types: DAMAGE_TYPES.map(type => ({...type, name: title(type.key), icon: type.hasIcon && MonsterModalComponent.prototype.damageTypeIcon(type.key)}))},
    template: table(['Icon', 'Word', 'Number', 'Color', 'Group', 'Monsters can resist it'], `
      @for (type of types; track type.key) {
        <tr>
          <td ${cell}>
            @if (type.icon) {
              <span class="damage-type" [attr.data-damage-type]="type.key"><ion-icon [src]="type.icon" aria-hidden="true" style="display: block; font-size: 28px"></ion-icon></span>
            } @else {
              <span style="color: var(--ion-color-medium)">None</span>
            }
          </td>
          <td ${cell}><span class="damage-type" [attr.data-damage-type]="type.key">{{type.name}}</span></td>
          <td ${cell}><span class="damage-type" [attr.data-damage-type]="type.key">12</span></td>
          <td ${cell}><app-story-color [type]="type.key"></app-story-color></td>
          <td ${cell}>{{type.group}}</td>
          <td ${cell}>{{type.canBeResisted ? 'Yes' : 'No'}}</td>
        </tr>
      }`),
  }),
};

export const EveryCondition: Story = {
  name: 'Every condition',
  render: () => ({
    props: {conditions: [
      ...CONDITION_TYPES.map(type => ({...type, sentences: [isNow(type), line('You are free of ', noun(type), '.')], icon: conditionIcon(type.key), lasts: type.seconds ? `${type.seconds} s` : 'Until removed'})),
      {key: 'new', name: 'Any other', sentences: [line('As the API says')], damageType: null, maxStacks: '', lasts: '', icon: conditionIcon('new')},
    ]},
    template: table(['Icon', 'In lists', 'In sentences', 'Color of', 'Stacks up to', 'Lasts'], `
      @for (condition of conditions; track condition.key) {
        <tr>
          <td ${cell}><span class="damage-type" [attr.data-damage-type]="condition.damageType"><ion-icon [src]="condition.icon" aria-hidden="true" style="display: block; font-size: 28px"></ion-icon></span></td>
          <td ${cell}><span class="damage-type" [attr.data-damage-type]="condition.damageType">{{condition.name}}</span></td>
          <td ${cell}>
            @for (line of condition.sentences; track $index) {
              <div><app-typed-text [text]="line.text" [parts]="line.parts"></app-typed-text></div>
            }
          </td>
          <td ${cell}>{{condition.damageType || 'Its type, or white without one'}}</td>
          <td ${cell}>{{condition.maxStacks}}</td>
          <td ${cell}>{{condition.lasts}}</td>
        </tr>
      }`),
  }),
};

const typeLines = DAMAGE_TYPES.filter(({key}) => key !== 'healing').map(({key, canBeResisted}) => ({
  heading: title(key),
  lines: [
    line('You lose ', ['12', key], ' hitpoints due to an attack by the snake.'),
    line('Critical hit! The snake loses ', ['24', key], ' hitpoints due to your attack. ', {text: '(6 overkill)', muted: true}),
    ...(canBeResisted ? [line('The snake is immune to ', [key, key], '.')] : []),
  ],
}));
const conditionLines = CONDITION_TYPES.map(type => ({
  heading: type.name,
  lines: [
    isNow(type),
    type.harmful
      ? line('You lose ', ['3', type.damageType], ' hitpoints due to the snake\'s ', noun(type), '.')
      : line('You are healed for ', ['1', type.damageType], ' hitpoint due to ', noun(type), '.'),
    line('You are free of ', noun(type), '.'),
    line('The ', noun(type), ' on you wears off.'),
  ],
}));
const healingLines = [{heading: 'Healing', lines: [
  line('You are healed for ', ['25', 'healing'], ' hitpoints. ', {text: '(19 overheal)', muted: true}),
]}];

const sentences = (groups: string) => `
  <div style="padding: 0 16px 16px">
    @for (group of ${groups}; track group.heading) {
      <p style="margin: 16px 0 4px; color: var(--ion-color-medium); font-size: 12px">{{group.heading}}</p>
      @for (line of group.lines; track $index) {
        <p style="margin: 0 0 6px"><app-typed-text [text]="line.text" [parts]="line.parts"></app-typed-text></p>
      }
    }
  </div>`;

export const InSentences: Story = {
  name: 'In sentences',
  render: () => ({
    props: {typeLines, otherLines: [...healingLines, ...conditionLines]},
    template: phones([['Every type of damage', sentences('typeLines')], ['Healing and every condition', sentences('otherLines')]]),
  }),
};

const fighter = {id: 'p', name: 'Alice', level: 4, hp: 62, maxHp: 100, icon: null, conditions: [] as object[]};
const snake = {...fighter, id: 'o', name: 'Snake', level: 5, hp: 49};
const move = (name: string, description: TypedText) => ({
  key: name, name, description: description.text, descriptionParts: description.parts, announcement: line(`You use ${name}.`), inventoryItemId: null, disabled: false,
});
const battle = (values: object = {}) => ({
  id: 1, status: 'ongoing', endReason: null, turn: 3, log: [], player: fighter, opponent: snake, availableActions: [], ...values,
});
const attack = (name: string, type: string) => move(name, line('Deals ', ['4-12', type], ' damage'));
const potion = move('Health Potion', line('Heals ', ['25 HP', 'healing']));

export const BattleConditions: Story = {
  name: 'In battle: conditions',
  render: () => ({
    props: {
      all: battle({
        player: {...fighter, conditions: [inBattle(poison, 2), inBattle(bleeding), inBattle(regeneration)]},
        opponent: {...snake, conditions: [inBattle(poison, 5), inBattle(bleeding, 3)]},
        availableActions: [attack('Stab', 'piercing'), potion],
      }),
      telling: battle({
        player: {...fighter, conditions: [inBattle(poison)]},
        log: [{turn: 3, lines: [
          line('You use Attack.'),
          line('The snake loses ', ['12', 'bludgeoning'], ' hitpoints due to your attack.'),
          line('You lose ', ['3', 'piercing'], ' hitpoints due to an attack by the snake. You are ', ['poisoned', 'poison'], '.'),
          line('You lose ', ['3', 'poison'], ' hitpoints due to the snake\'s ', ['poison', 'poison'], '.'),
        ]}],
      }),
    },
    template: phones([
      ['Choosing a move', '<app-story-battle [battle]="all"></app-story-battle>'],
      ['While the turn is told', '<app-story-battle [battle]="telling" [lines]="telling.log[0].lines"></app-story-battle>'],
    ]),
  }),
};

const moveTypes = DAMAGE_TYPES.filter(({key}) => key !== 'healing');
const perScreen = 6;
const moveScreens = Array.from({length: Math.ceil(moveTypes.length / perScreen)}, (_, index) => battle({
  availableActions: [
    ...moveTypes.slice(index * perScreen, (index + 1) * perScreen).map(({key}) => attack(title(key), key)),
    ...((index + 1) * perScreen >= moveTypes.length ? [
      potion,
      {...attack('Not now', 'fire'), disabled: true},
    ] : []),
  ],
}));

export const BattleMoves: Story = {
  name: 'In battle: moves',
  render: () => ({
    props: {moveScreens},
    template: phones(moveScreens.map((_, index) => [`Moves ${index + 1} of ${moveScreens.length}`, `<app-story-battle [battle]="moveScreens[${index}]"></app-story-battle>`])),
  }),
};

const log = [
  {turn: 1, lines: [line('You use Attack.'), ...typeLines.slice(0, 7).map(({lines}) => lines[0])]},
  {turn: 2, lines: [line('You use Attack.'), ...typeLines.slice(7).map(({lines}) => lines[0])]},
  {turn: 3, lines: [line('You use Health Potion.'), ...healingLines[0].lines, ...conditionLines.map(({lines}) => lines[1])]},
];

export const BattleLog: Story = {
  name: 'Battle log',
  render: () => ({
    props: {log},
    template: phones([['Every type and condition', '<div style="position: relative; height: 1010px"><app-battle-log-modal class="ion-page" [log]="log"></app-battle-log-modal></div>']]),
  }),
};

const hp = {current: 68, max: 100, regenPerHour: 0, progress: 0, nextChangeInSeconds: null};
const conditions = [active(poison, {stacks: 2, expiresInSeconds: 24}), active(bleeding, {expiresInSeconds: 12}), active(regeneration)];
const many = [...conditions, ...madeUp.filter(({damageType}) => ['fire', 'cold', 'electric', 'acid', 'psychic'].includes(damageType!))];
const header = (height: number, attributes: string) => `
  <div style="height: ${height}px; background: #56664c">
    <div style="position: relative"><app-hp-bar [hp]="hp" [conditionsReceivedAt]="now" ${attributes}></app-hp-bar></div>
  </div>`;

export const OnTheMap: Story = {
  name: 'On the map',
  render: () => ({
    props: {hp, now: NOW, conditions, many, single: [[active(poison)], [active(bleeding)], [active(regeneration)]]},
    template: phones([
      ['Below HP bar, the default', header(110, '[conditions]="conditions" conditionDisplay="below"')],
      ['Below HP bar, in a battle', header(110, '[conditions]="conditions" conditionDisplay="below" [paused]="true"')],
      ['Inside HP bar. Bleeding stops healing', header(60, '[conditions]="conditions" conditionDisplay="inside"')],
      ['Inside HP bar, with more than fit', header(60, '[conditions]="many" conditionDisplay="inside"')],
      ['Inside HP bar: poison, bleeding and regeneration, each alone', [0, 1, 2].map(index => header(40, `[conditions]="single[${index}]" conditionDisplay="inside"`)).join('')],
    ]),
  }),
};

export const NewConditions: Story = {
  name: 'Conditions without an icon',
  render: () => ({
    props: {hp, now: NOW, conditions: [...madeUp, withoutType]},
    template: phones([['Made up: one for each type, and one without a type', header(330, '[conditions]="conditions" conditionDisplay="below"')]]),
  }),
};

const status = (values: Partial<PlayerStatus>, diesInSeconds: number | null = null): PlayerStatus => (
  {hp: {...hp, current: 14, diesInSeconds}, anchoredAt: NOW, receivedAt: NOW, conditions: [], ...values}
);

export const AroundABattle: Story = {
  name: 'Before and after a battle',
  render: () => ({
    props: {
      safe: status({conditions}),
      onePoison: status({conditions: [active(poison, {stacks: 3})]}, 12),
      oneBleeding: status({conditions: [active(bleeding, {stacks: 3})]}, 12),
      both: status({conditions}, 8),
    },
    template: phones([
      ['After it, with every condition', 'safe'],
      ['After it, when poison will kill you', 'onePoison'],
      ['After it, when bleeding will kill you', 'oneBleeding'],
      ['After it, when both will', 'both'],
      ['In an unfinished battle', 'safe" [paused]="true'],
    ].map(([heading, value]): [string, string] => [heading, `<div style="padding: 16px"><app-player-status [status]="${value}"></app-player-status></div>`])),
  }),
};

const resistible = DAMAGE_TYPES.filter(({canBeResisted}) => canBeResisted).map(({key}) => key);
const sampleMonster = {id: 7, name: 'Snake', classification: 'beast', level: 5, hp: 70, defense: 2, minDamage: 4, maxDamage: 12, autoSpawn: true, dropsGold: false, items: []};
const attacks = [
  ...moveTypes.map(({key}) => ({key, name: title(key), description: line('Deals ', ['4-12', key], ' damage')})),
  {key: 'bite', name: 'Bite', description: line('Deals ', ['4-12', 'piercing'], ' damage and ', ['poison', 'poison'])},
];

export const Compendium: Story = {
  name: 'In the compendium',
  render: () => ({
    props: {
      attacker: new Monster({...sampleMonster, attacks}),
      immune: new Monster({...sampleMonster, attacks: [], immunities: resistible}),
      resistant: new Monster({...sampleMonster, attacks: [], resistances: resistible}),
    },
    template: phones([['Attacks', 'attacker'], ['Immunities', 'immune'], ['Resistances', 'resistant']].map(([heading, monster]): [string, string] => (
      [heading, `<div style="position: relative; height: 1180px"><app-monster-modal class="ion-page" [monster]="${monster}"></app-monster-modal></div>`]
    ))),
  }),
};

const amulet = {...wornSword, itemType: 'amulet', name: 'Sample Amulet', icon: 'pendant', equipped: false, attack: 0};

export const OnItems: Story = {
  name: 'On items',
  render: () => ({
    props: {
      immune: new InventoryItem({...amulet, id: 'immune', bonuses: resistible.map(type => `immune to ${type}`)}),
      resistant: new InventoryItem({...amulet, id: 'resistant', bonuses: resistible.map(type => `resistant to ${type}`)}),
    },
    template: phones([
      ['Item sheet', '<app-item-sheet [item]="immune" [worn]="[]" [otherStacks]="[]" [busy]="false"></app-item-sheet>'],
      ['List of items', '<app-item-list [items]="[resistant]"></app-item-list>'],
    ]),
  }),
};
