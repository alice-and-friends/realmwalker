import {IonicModule} from '@ionic/angular/lazy';
import type {Meta, StoryObj} from '@storybook/angular';
import {componentWrapperDecorator, moduleMetadata} from '@storybook/angular';
import {EndingModule} from '../ending/ending.module';
import {ButtonComponent} from './button.component';
import {ButtonModule} from './button.module';
import {StoryScreen, StoryScreensModule} from './story-screens';

const meta: Meta<ButtonComponent> = {
  title: 'Design System/Button',
  component: ButtonComponent,
  tags: ['autodocs'],
  decorators: [
    moduleMetadata({imports: [ButtonModule, EndingModule, IonicModule, StoryScreensModule]}),
    componentWrapperDecorator(story => `
      <div style="box-sizing: border-box; min-height: 100vh; background: #1e1e1e; color: #fff">${story}</div>
    `),
  ],
  parameters: {
    layout: 'fullscreen',
    docs: {description: {component: `
The one button of the game: \`<button appButton>\`, from \`ButtonModule\`. No game screen uses it yet.

| Role | Use it for | Write |
|---|---|---|
| Primary | The main thing to do on a screen. One per screen | \`<button appButton>\` |
| Secondary | Everything else, such as Cancel | \`kind="secondary"\` |
| Destructive | Danger, such as Battle | \`kind="destructive"\` |
| Success | Taking something, such as Take all | \`kind="success"\` |
| Compact | Inside a row: minus, plus, Buy | \`size="compact"\`, with any kind |
| Icon only | Close and other lone icons | \`size="icon"\` and an \`aria-label\` |

- Full buttons are 52px tall. Compact and icon buttons look like 34px and take taps in 48px, so keep their centers at least 48px apart.
- Every button has 6px corners. Pressed is one shade darker, disabled is 40% opacity.
- While something is on its way: \`[busy]="equipping" busyLabel="Equipping"\`. The button can't be pressed then.
- Don't set colors, heights or corners in a screen. Space between buttons belongs to the screen.
    `}},
  },
};

export default meta;
type Story = StoryObj<ButtonComponent>;

const phone = (content: string) => `<div style="box-sizing: border-box; width: 375px; max-width: 100%; padding: 16px">${content}</div>`;

interface Comparison {
  title: string;
  screen: StoryScreen;
  space: string; // Around the new buttons: as on the screen
  buttons: string;
}

// The game's real screens on both kinds of phone, and the new buttons as wide as they would be there
const compare = (rows: Comparison[]) => ({template: rows.map(({title, screen, space, buttons}) => `
  <h2 style="margin: 0; padding: 24px 16px 0">${title}</h2>
  <div style="display: flex; flex-wrap: wrap; align-items: flex-start; gap: 16px 24px; padding: 12px 0 8px">
    <section><p style="margin: 0 16px 8px">Today, Android</p><app-story-screen screen="${screen}" phone="md"></app-story-screen></section>
    <section><p style="margin: 0 16px 8px">Today, iPhone</p><app-story-screen screen="${screen}" phone="ios"></app-story-screen></section>
    <section><p style="margin: 0 16px 8px">New, both</p><div style="box-sizing: border-box; width: 375px; background: #121212; padding: ${space}">${buttons}</div></section>
  </div>
`).join('')});
const stack = (buttons: string) => `<div style="display: grid; gap: 8px">${buttons}</div>`;
const stepper = `
  <div style="display: flex; align-items: center; gap: 8px">
    <button appButton kind="secondary" size="compact" aria-label="One less">−</button>
    <strong style="min-width: 30px; text-align: center">3x</strong>
    <button appButton kind="secondary" size="compact" aria-label="One more">+</button>
  </div>`;

export const Playground: Story = {
  args: {kind: 'primary', size: 'full', disabled: false, busy: false, busyLabel: 'Equipping'},
  argTypes: {
    kind: {control: 'select', options: ['primary', 'secondary', 'destructive', 'success']},
    size: {control: 'select', options: ['full', 'compact', 'icon']},
  },
  render: args => ({
    props: args,
    template: phone(`<button appButton [kind]="kind" [size]="size" [disabled]="disabled" [busy]="busy" [busyLabel]="busyLabel">Equip</button>`),
  }),
};

export const TodayAndNew: Story = {
  name: 'Today and new: full buttons',
  render: () => compare([
    {title: 'Monster', screen: 'dungeon', space: '12px', buttons: stack(`
      <button appButton kind="secondary"><ion-icon src="/assets/icon/switch-weapon.svg" aria-hidden="true"></ion-icon>Change equipment</button>
      <button appButton kind="destructive"><ion-icon src="/assets/icon/light-sabers.svg" aria-hidden="true"></ion-icon>Battle!</button>
    `)},
    {title: 'Battle site', screen: 'site', space: '12px 20px', buttons: '<button appButton>Journey onwards</button>'},
    {title: 'Landmark', screen: 'renewable', space: '12px', buttons: stack(`
      <button appButton kind="success">Take all</button>
      <button appButton>No thanks</button>
    `)},
    {title: 'Item sheet', screen: 'sheet', space: '12px 22px', buttons: '<button appButton kind="secondary">Equip</button>'},
  ]),
};

export const TodayAndNewSmall: Story = {
  name: 'Today and new: small buttons',
  render: () => compare([
    {title: 'Splitting a stack', screen: 'split', space: '12px 16px', buttons: `
      <div style="display: grid; justify-items: center; gap: 16px">${stepper}
        <div style="display: flex; gap: 8px; width: 100%">
          <button appButton kind="secondary">Cancel</button>
          <button appButton kind="secondary">Split</button>
        </div>
      </div>
    `},
    {title: 'Selling', screen: 'sell', space: '12px', buttons: `
      <div style="display: flex; align-items: center; justify-content: space-between">${stepper}<button appButton size="compact">Sell 3 for 150 gold</button></div>
    `},
    {title: 'Buying', screen: 'buy', space: '12px', buttons: '<div style="display: flex; justify-content: flex-end"><button appButton size="compact">Buy</button></div>'},
    {title: 'Character', screen: 'character', space: '12px', buttons: `
      <div style="display: grid; justify-items: end; gap: 16px">
        <button appButton size="icon" aria-label="Close"><ion-icon name="close" aria-hidden="true"></ion-icon></button>
        <button appButton kind="secondary" size="compact">Unequip</button>
        <button appButton kind="secondary" size="compact">Equip</button>
      </div>
    `},
  ]),
};

export const TodayAndNewStates: Story = {
  name: 'Today and new: disabled and busy',
  render: () => compare([
    {title: 'Busy: a battle starts', screen: 'dungeon', space: '12px', buttons: stack(`
      <button appButton kind="secondary" disabled>Change equipment</button>
      <button appButton kind="destructive" busy busyLabel="Starting">Battle!</button>
    `)},
    {title: 'Busy: an item is being equipped', screen: 'busySheet', space: '12px 22px', buttons: '<button appButton kind="secondary" busy busyLabel="Equipping">Equip</button>'},
  ]),
  // The sample server never answers, so this stays busy
  play: async ({canvasElement}) => {
    for (let tries = 0; tries < 40 && canvasElement.querySelectorAll('ion-button.hydrated[color=danger]').length < 2; tries++) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    canvasElement.querySelectorAll<HTMLElement>('ion-button[color=danger]').forEach(button => button.click());
  },
};

// The ending screen brings its own button styles, so today's are shown in the real component
export const TodayEnding: Story = {
  name: 'Today and new: battle ending',
  render: () => ({template: `
    <div style="display: flex; flex-wrap: wrap; gap: 24px; padding: 16px 0">
      <section><p style="margin: 0 16px 8px">Today, both</p>
        <div style="position: relative; width: 375px; height: 560px; overflow: hidden">
          <app-ending kind="over" size="small">
            <button footer type="button">Keep fighting</button>
            <button footer type="button" class="secondary">Abandon battle</button>
          </app-ending>
        </div>
      </section>
      <section><p style="margin: 0 16px 8px">New, both</p>
        <div style="box-sizing: border-box; display: grid; gap: 10px; width: 375px; padding: 16px 20px; background: #121212">
          <button appButton>Keep fighting</button>
          <button appButton kind="secondary">Abandon battle</button>
        </div>
      </section>
    </div>
  `}),
};

export const EveryState: Story = {
  render: () => ({
    props: {kinds: ['primary', 'secondary', 'destructive', 'success']},
    template: phone(`
      <div style="display: grid; gap: 12px">
        <ng-container *ngFor="let kind of kinds">
          <button appButton [kind]="kind">{{kind}}</button>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px">
            <button appButton [kind]="kind" disabled>Disabled</button>
            <button appButton [kind]="kind" busy busyLabel="Working">Busy</button>
          </div>
        </ng-container>
        <div style="display: flex; align-items: center; gap: 16px">
          <button appButton size="compact" *ngFor="let kind of kinds" [kind]="kind">Sell</button>
        </div>
        <div style="display: flex; align-items: center; gap: 16px">
          <button appButton size="compact" disabled>Sell</button>
          <button appButton size="compact" busy busyLabel="Selling">Sell</button>
          <button appButton size="icon" aria-label="Close"><ion-icon name="close" aria-hidden="true"></ion-icon></button>
          <button appButton size="icon" aria-label="Close" disabled><ion-icon name="close" aria-hidden="true"></ion-icon></button>
          <button appButton size="icon" aria-label="Close" busy><ion-icon name="close" aria-hidden="true"></ion-icon></button>
        </div>
      </div>
    `),
  }),
};
