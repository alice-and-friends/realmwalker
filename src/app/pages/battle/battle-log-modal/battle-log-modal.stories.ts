import {IonicModule} from '@ionic/angular/lazy';
import type {Meta, StoryObj} from '@storybook/angular';
import {moduleMetadata} from '@storybook/angular';
import {StoryScreensModule} from '../../../components/button/story-screens';
import {TypedTextModule} from '../../../components/typed-text/typed-text.module';
import {BattleLogTurn} from '../../../models/battle';
import {TypedText} from '../../../models/typed-text';
import {BattleLogModalComponent} from './battle-log-modal.component';

// The lines are written out here as the API should send them. [12|piercing] is a part with a damage type, and
// {(3 overkill)} a muted one.
function line(marked: string): TypedText {
  const parts = marked.split(/(\[[^\]]+\]|\{[^}]+\})/).filter(piece => piece).map(piece => {
    if (piece.startsWith('{')) return {text: piece.slice(1, -1), muted: true};
    if (!piece.startsWith('[')) return {text: piece};
    const [text, damageType] = piece.slice(1, -1).split('|');
    return {text, damageType};
  });
  return {text: parts.map(({text}) => text).join(''), parts};
}

const battle = (...turns: string[][]): BattleLogTurn[] => turns.map((lines, index) => ({turn: index + 1, lines: lines.map(line)}));

const oneSnake = battle(
  [
    'You use Attack.',
    'The snake loses [12|piercing] hitpoints due to your attack.',
    'The snake\'s attack missed.',
  ],
  [
    'You use Attack.',
    'Your attack missed.',
    'You lose [3|piercing] hitpoints due to an attack by the snake. You are [poisoned|poison].',
    'You lose [3|poison] hitpoints due to the snake\'s [poison|poison].',
  ],
  [
    'You use Health Potion.',
    'You are healed for [25|healing] hitpoints. {(19 overheal)}',
    'You lose [5|piercing] hitpoints due to an attack by the snake.',
    'You lose [3|poison] hitpoints due to the snake\'s [poison|poison].',
  ],
  [
    'You use Attack.',
    'Critical hit! The snake loses [24|piercing] hitpoints due to your attack. {(6 overkill)}',
    'You defeat the snake.',
  ],
);

// Jane and John against two snakes. Each line as Jane, John and someone watching read it.
const twoSnakes: [jane: string, john: string, onlooker: string][][] = [
  [
    ['You use Attack.', 'Jane uses Attack.', 'Jane uses Attack.'],
    [
      'A snake loses [12|piercing] hitpoints due to your attack.',
      'A snake loses [12|piercing] hitpoints due to an attack by Jane.',
      'A snake loses [12|piercing] hitpoints due to an attack by Jane.',
    ],
    ['John uses Attack.', 'You use Attack.', 'John uses Attack.'],
    ['John\'s attack missed.', 'Your attack missed.', 'John\'s attack missed.'],
    [
      'You lose [3|piercing] hitpoints due to an attack by a snake. You are [poisoned|poison].',
      'Jane loses [3|piercing] hitpoints due to an attack by a snake. Jane is [poisoned|poison].',
      'Jane loses [3|piercing] hitpoints due to an attack by a snake. Jane is [poisoned|poison].',
    ],
    [
      'John loses [7|piercing] hitpoints due to an attack by a snake.',
      'You lose [7|piercing] hitpoints due to an attack by a snake.',
      'John loses [7|piercing] hitpoints due to an attack by a snake.',
    ],
    [
      'You lose [3|poison] hitpoints due to a snake\'s [poison|poison].',
      'Jane loses [3|poison] hitpoints due to a snake\'s [poison|poison].',
      'Jane loses [3|poison] hitpoints due to a snake\'s [poison|poison].',
    ],
  ],
  [
    ['You use Attack.', 'Jane uses Attack.', 'Jane uses Attack.'],
    [
      'Critical hit! A snake loses [24|piercing] hitpoints due to your attack. {(6 overkill)}',
      'Critical hit! A snake loses [24|piercing] hitpoints due to an attack by Jane. {(6 overkill)}',
      'Critical hit! A snake loses [24|piercing] hitpoints due to an attack by Jane. {(6 overkill)}',
    ],
    ['You defeat a snake.', 'Jane defeats a snake.', 'Jane defeats a snake.'],
    ['John uses Health Potion.', 'You use Health Potion.', 'John uses Health Potion.'],
    [
      'John is healed for [25|healing] hitpoints. {(18 overheal)}',
      'You are healed for [25|healing] hitpoints. {(18 overheal)}',
      'John is healed for [25|healing] hitpoints. {(18 overheal)}',
    ],
    ['A snake\'s attack missed.', 'A snake\'s attack missed.', 'A snake\'s attack missed.'],
    [
      'You lose [3|poison] hitpoints due to a snake\'s [poison|poison].',
      'Jane loses [3|poison] hitpoints due to a snake\'s [poison|poison].',
      'Jane loses [3|poison] hitpoints due to a snake\'s [poison|poison].',
    ],
  ],
  [
    ['You use Attack.', 'Jane uses Attack.', 'Jane uses Attack.'],
    [
      'A snake loses [12|piercing] hitpoints due to your attack.',
      'A snake loses [12|piercing] hitpoints due to an attack by Jane.',
      'A snake loses [12|piercing] hitpoints due to an attack by Jane.',
    ],
    ['John uses Attack.', 'You use Attack.', 'John uses Attack.'],
    [
      'A snake loses [13|piercing] hitpoints due to an attack by John.',
      'A snake loses [13|piercing] hitpoints due to your attack.',
      'A snake loses [13|piercing] hitpoints due to an attack by John.',
    ],
    ['A snake\'s attack missed.', 'A snake\'s attack missed.', 'A snake\'s attack missed.'],
    [
      'You lose [3|poison] hitpoints due to a snake\'s [poison|poison].',
      'Jane loses [3|poison] hitpoints due to a snake\'s [poison|poison].',
      'Jane loses [3|poison] hitpoints due to a snake\'s [poison|poison].',
    ],
    ['The [poison|poison] on you wears off.', 'The [poison|poison] on Jane wears off.', 'The [poison|poison] on Jane wears off.'],
  ],
  [
    ['You use Attack.', 'Jane uses Attack.', 'Jane uses Attack.'],
    ['Your attack missed.', 'Jane\'s attack missed.', 'Jane\'s attack missed.'],
    ['John uses Attack.', 'You use Attack.', 'John uses Attack.'],
    [
      'A snake loses [12|piercing] hitpoints due to an attack by John. {(7 overkill)}',
      'A snake loses [12|piercing] hitpoints due to your attack. {(7 overkill)}',
      'A snake loses [12|piercing] hitpoints due to an attack by John. {(7 overkill)}',
    ],
    ['John defeats a snake.', 'You defeat a snake.', 'John defeats a snake.'],
  ],
];
const seenBy = (viewer: 0 | 1 | 2) => battle(...twoSnakes.map(turn => turn.map(views => views[viewer])));

// Both start after a while, with 20 HP left
const killedByABlow = battle(
  [
    'You use Attack.',
    'Your attack missed.',
    'You lose [14|bludgeoning] hitpoints due to an attack by the cave troll.',
  ],
  [
    'You use Attack.',
    'The cave troll loses [12|piercing] hitpoints due to your attack.',
    'You lose [15|bludgeoning] hitpoints due to an attack by the cave troll. {(9 overkill)}',
    'The cave troll defeats you.',
    'You are dead.',
  ],
);

const killedByPoison = battle(
  [
    'You use Attack.',
    'The snake loses [12|piercing] hitpoints due to your attack.',
    'You lose [15|piercing] hitpoints due to an attack by the snake. You are [poisoned|poison].',
    'You lose [3|poison] hitpoints due to the snake\'s [poison|poison].',
  ],
  [
    'You use Attack.',
    'Your attack missed.',
    'The snake\'s attack missed.',
    'You lose [3|poison] hitpoints due to the snake\'s [poison|poison]. {(1 overkill)}',
    'The snake defeats you.',
    'You are dead.',
  ],
);

// Seen by Jane, who doesn't make it
const snakeAndTroll = battle(
  [
    'You use Attack.',
    'The snake loses [12|piercing] hitpoints due to your attack.',
    'The cave troll loses [14|bludgeoning] hitpoints due to an attack by John.',
    'The snake\'s attack missed.',
    'John loses [22|bludgeoning] hitpoints due to an attack by the cave troll. {(4 overkill)}',
    'The cave troll defeats John.',
  ],
  [
    'You use Attack.',
    'Your attack missed.',
    'You lose [4|piercing] hitpoints due to an attack by the snake.',
    'Critical hit! You lose [40|bludgeoning] hitpoints due to an attack by the cave troll. {(9 overkill)}',
    'The cave troll defeats you.',
    'You are dead.',
  ],
);

const otherLines: [when: string, line: TypedText][] = ([
  ['A player attacks you', 'You lose [7|bludgeoning] hitpoints due to an attack by Jane.'],
  ['Your own move costs you HP', 'You lose [5|necrotic] hitpoints due to your own attack.'],
  ['One hitpoint', 'You lose [1|bleeding] hitpoint due to the wolf\'s [bleeding|bleeding].'],
  ['Your poison', 'The snake loses [6|poison] hitpoints due to your [poison|poison].'],
  ['Another player\'s poison', 'The snake loses [6|poison] hitpoints due to John\'s [poison|poison].'],
  ['Poison from nobody we know', 'You lose [3|poison] hitpoints due to [poison|poison].'],
  ['Regeneration', 'You are healed for [2|healing] hitpoints due to [regeneration|healing].'],
  ['Healed at full HP', 'You are healed for [25|healing] hitpoints. {(25 overheal)}'],
  ['Immune', 'The snake is immune to [poison|poison].'],
  ['A condition is removed', 'You are free of [poison|poison].'],
  ['Unable to act', 'You can\'t act this turn.'],
  ['Fleeing', 'You flee.'],
] as [string, string][]).map(([when, marked]) => [when, line(marked)]);

// As tall as they need to be to show the whole battle
const phones = (height: number, logs: [heading: string, log: string][]) => `
  <div style="display: flex; flex-wrap: wrap; gap: 24px; padding: 24px; color: #fff">
    ${logs.map(([heading, log]) => `
      <section>
        <h2 style="margin: 0 0 12px; font-size: 18px">${heading}</h2>
        <app-story-screen>
          <div style="position: relative; height: ${height}px"><app-battle-log-modal class="ion-page" [log]="${log}"></app-battle-log-modal></div>
        </app-story-screen>
      </section>`).join('')}
  </div>`;

const meta: Meta<BattleLogModalComponent> = {
  title: 'Components/Battle Log',
  component: BattleLogModalComponent,
  tags: ['autodocs'],
  decorators: [moduleMetadata({imports: [IonicModule, StoryScreensModule, TypedTextModule]})],
  parameters: {
    layout: 'fullscreen',
    docs: {description: {component: `
What happened in a battle, in the style of the old narrator, which borrows from Tibia. The API writes these lines (BattleNarrator).

- **Each turn starts with the player's move:** "You use Attack." It is the first thing the battle screen tells too. Monsters' moves have no such line.
- **Who loses what, and why:** "The snake loses 12 hitpoints due to your attack." These lines never name the move.
- **From the reader's side:** you are "you", and everyone else has a name. The same battle reads differently for each of them.
- **Misses:** "Your attack missed.", "The snake's attack missed." They don't say who the target was.
- **Monsters:** "the snake" if it is the only one of its kind in the battle, "a snake" if there were more from the start, also when only one is left.
- **Numbers are the whole blow.** What was more than needed comes after it in grey: "(3 overkill)", "(15 overheal)".
- **Colors:** numbers and conditions have the color of their damage type. All of them are in [Damage Types and Conditions](?path=/docs/design-system-damage-types-and-conditions--docs).
    `}},
  },
};

export default meta;
type Story = StoryObj<BattleLogModalComponent>;

export const OneMonster: Story = {
  name: 'One monster',
  parameters: {docs: {description: {story: 'You against a snake, with a missed attack from each side, poison, a healing potion and a critical hit.'}}},
  render: () => ({props: {oneSnake}, template: phones(680, [['You', 'oneSnake']])}),
};

export const TwoPlayersTwoSnakes: Story = {
  name: 'Two players, two snakes',
  parameters: {docs: {description: {story: `
The same battle as Jane, John and someone watching read it. Both monsters are snakes, so it is "a snake". The game has no such battles yet, so whose turn it is when is made up.`}}},
  render: () => ({
    props: {jane: seenBy(0), john: seenBy(1), onlooker: seenBy(2)},
    template: phones(1120, [['Jane', 'jane'], ['John', 'john'], ['Someone watching', 'onlooker']]),
  }),
};

export const YouDie: Story = {
  name: 'You die',
  parameters: {docs: {description: {story: 'From a blow, and from poison after the snake has missed. "You are dead." is always the last line.'}}},
  render: () => ({
    props: {killedByABlow, killedByPoison},
    template: phones(560, [['Killed by a blow', 'killedByABlow'], ['Killed by poison', 'killedByPoison']]),
  }),
};

export const DifferentMonsters: Story = {
  name: 'Two different monsters',
  parameters: {docs: {description: {story: 'Jane\'s side of a battle that she and John lose. There is one of each monster, so it is "the snake" and "the cave troll".'}}},
  render: () => ({props: {snakeAndTroll}, template: phones(480, [['Jane', 'snakeAndTroll']])}),
};

export const OtherLines: Story = {
  name: 'Other lines',
  parameters: {docs: {description: {story: 'What the battles above don\'t show.'}}},
  render: () => ({
    props: {otherLines},
    template: `
      <app-story-screen>
        <dl style="margin: 0; padding: 16px">
          @for (entry of otherLines; track entry) {
            <dt style="font-size: 12px; color: var(--ion-color-medium)">{{entry[0]}}</dt>
            <dd style="margin: 0 0 12px"><app-typed-text [text]="entry[1].text" [parts]="entry[1].parts"></app-typed-text></dd>
          }
        </dl>
      </app-story-screen>`,
  }),
};
