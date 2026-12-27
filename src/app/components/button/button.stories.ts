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
      <div style="background: #1e1e1e; color: #fff">${story}</div>
    `),
  ],
  parameters: {
    layout: 'fullscreen',
    docs: {description: {component: `
The one button of the game: \`<app-button>\`, from \`ButtonModule\`. No game screen uses it yet. It is Ionic's button as on Android, the same on every phone, with its own corners and secondary color.

| Role | Use it for | Write |
|---|---|---|
| Primary | The main thing to do on a screen | \`<app-button>\` |
| Secondary | Everything else, such as Cancel | \`kind="secondary"\` |
| Destructive | Danger, such as Battle | \`kind="destructive"\` |
| Success | Taking something, such as Take all | \`kind="success"\` |
| Compact | Inside a row: minus, plus, Buy | \`size="compact"\`, with any kind |
| Icon only | Close and other lone icons | \`size="icon"\` and an \`aria-label\` |

- Full buttons are 36px tall, also when there is only one.
- Compact and icon buttons look small and take taps in 48px, so keep their centers at least 48px apart.
- Buttons have a margin of 4px above and below, and 2px beside them. A screen that sets its own spaces takes it away with \`--margin: 0\`.
- While something is on its way: \`[busy]="equipping" busyLabel="Equipping"\`. The button looks disabled then, with a spinner, and can't be pressed.
- Don't set colors, heights or corners in a screen.
    `}},
  },
};

export default meta;
type Story = StoryObj<ButtonComponent>;

const phone = (content: string) => `<app-story-screen><div style="padding: 16px">${content}</div></app-story-screen>`;

interface Comparison {
  title: string;
  screen: StoryScreen;
  space: string; // Around the new buttons: as on the screen
  buttons: string;
}

// The game's real screens as on Android, and the new buttons as wide as they would be there
const compare = (rows: Comparison[]) => ({template: rows.map(({title, screen, space, buttons}) => `
  <h2 style="margin: 0; padding: 24px 16px 0">${title}</h2>
  <div style="display: flex; flex-wrap: wrap; align-items: flex-start; gap: 16px 24px; padding: 12px 0 8px">
    <section><p style="margin: 0 16px 8px">Today, Android</p><app-story-screen screen="${screen}"></app-story-screen></section>
    <section><p style="margin: 0 16px 8px">New, every phone</p><app-story-screen><div style="padding: ${space}">${buttons}</div></app-story-screen></section>
  </div>
`).join('')});
const stepper = `
  <div style="display: flex; align-items: center; gap: 8px">
    <app-button kind="secondary" size="compact" aria-label="One less">−</app-button>
    <strong style="min-width: 30px; text-align: center">3x</strong>
    <app-button kind="secondary" size="compact" aria-label="One more">+</app-button>
  </div>`;

export const Playground: Story = {
  args: {kind: 'primary', size: 'full', disabled: false, busy: false, busyLabel: 'Equipping'},
  argTypes: {
    kind: {control: 'select', options: ['primary', 'secondary', 'destructive', 'success']},
    size: {control: 'select', options: ['full', 'compact', 'icon']},
  },
  render: args => ({
    props: args,
    template: phone(`<app-button [kind]="kind" [size]="size" [disabled]="disabled" [busy]="busy" [busyLabel]="busyLabel">Equip</app-button>`),
  }),
};

export const TodayAndNew: Story = {
  name: 'Today and new: full buttons',
  render: () => compare([
    {title: 'Monster', screen: 'dungeon', space: '8px 10px', buttons: `
      <app-button kind="secondary"><ion-icon slot="start" src="/assets/icon/switch-weapon.svg" aria-hidden="true"></ion-icon>Change equipment</app-button>
      <app-button kind="destructive"><ion-icon slot="start" src="/assets/icon/light-sabers.svg" aria-hidden="true"></ion-icon>Battle!</app-button>
    `},
    {title: 'Battle site', screen: 'site', space: '8px 10px', buttons: '<app-button>Journey onwards</app-button>'},
    {title: 'Landmark', screen: 'renewable', space: '8px 10px', buttons: `
      <app-button kind="success">Take all</app-button>
      <app-button kind="secondary">No thanks</app-button>
    `},
    {title: 'Item sheet', screen: 'sheet', space: '8px 20px', buttons: '<app-button kind="secondary">Equip</app-button>'},
  ]),
};

export const TodayAndNewSmall: Story = {
  name: 'Today and new: small buttons',
  render: () => compare([
    {title: 'Splitting a stack', screen: 'split', space: '12px 15.5px; --margin: 0', buttons: `
      <div style="display: grid; justify-items: center; gap: 16px">${stepper}
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; width: 100%">
          <app-button kind="secondary">Cancel</app-button>
          <app-button>Split</app-button>
        </div>
      </div>
    `},
    {title: 'Selling', screen: 'sell', space: '8px 10px', buttons: `
      <div style="display: flex; align-items: center; justify-content: space-between">${stepper}<app-button size="compact">Sell 3 for 150 gold</app-button></div>
    `},
    {title: 'Buying', screen: 'buy', space: '8px 10px', buttons: '<div style="display: flex; justify-content: flex-end"><app-button size="compact">Buy</app-button></div>'},
    {title: 'Character', screen: 'character', space: '8px 10px', buttons: `
      <div style="display: grid; justify-items: end; gap: 16px">
        <ion-buttons><app-button size="icon" aria-label="Close"><ion-icon name="close" aria-hidden="true"></ion-icon></app-button></ion-buttons>
        <app-button kind="secondary" size="compact">Unequip</app-button>
        <app-button kind="secondary" size="compact">Equip</app-button>
      </div>
    `},
  ]),
};

export const TodayAndNewStates: Story = {
  name: 'Today and new: disabled and busy',
  render: () => compare([
    {title: 'Busy: a battle starts', screen: 'busyDungeon', space: '8px 10px', buttons: `
      <app-button kind="secondary" disabled><ion-icon slot="start" src="/assets/icon/switch-weapon.svg" aria-hidden="true"></ion-icon>Change equipment</app-button>
      <app-button kind="destructive" busy busyLabel="Starting">Battle!</app-button>
    `},
    {title: 'Busy: an item is being equipped', screen: 'busySheet', space: '8px 20px', buttons: '<app-button kind="secondary" busy busyLabel="Equipping">Equip</app-button>'},
  ]),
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
      <section><p style="margin: 0 16px 8px">New, every phone</p>
        <app-story-screen><div style="padding: 8px 10px">
          <app-button>Keep fighting</app-button>
          <app-button kind="secondary">Abandon battle</app-button>
        </div></app-story-screen>
      </section>
    </div>
  `}),
};

// Ionic's full-width buttons at 80% opacity, text included (main-menu-page.component.scss)
export const Login: Story = {
  name: 'Today: login screen',
  render: () => ({template: `
    <div style="display: flex; flex-wrap: wrap; gap: 24px; padding: 16px 0">
      <section><p style="margin: 0 16px 8px">Before login</p><app-story-screen screen="login"></app-story-screen></section>
      <section><p style="margin: 0 16px 8px">Logged in</p><app-story-screen screen="loggedIn"></app-story-screen></section>
    </div>
  `}),
};

export const EveryState: Story = {
  render: () => ({
    props: {kinds: ['primary', 'secondary', 'destructive', 'success']},
    template: phone(`
      <div style="display: grid; grid-template-columns: 100%">
        <ng-container *ngFor="let kind of kinds">
          <app-button [kind]="kind">{{kind}}</app-button>
          <div style="display: grid; grid-template-columns: 1fr 1fr">
            <app-button [kind]="kind" disabled>Disabled</app-button>
            <app-button [kind]="kind" busy busyLabel="Working">Busy</app-button>
          </div>
        </ng-container>
        <div style="display: flex; align-items: center; gap: 16px">
          <app-button size="compact" *ngFor="let kind of kinds" [kind]="kind">Sell</app-button>
        </div>
        <div style="display: flex; align-items: center">
          <app-button size="compact" disabled>Sell</app-button>
          <app-button size="compact" busy busyLabel="Selling">Sell</app-button>
          <app-button size="icon" aria-label="Close"><ion-icon name="close" aria-hidden="true"></ion-icon></app-button>
          <app-button size="icon" aria-label="Close" disabled><ion-icon name="close" aria-hidden="true"></ion-icon></app-button>
          <app-button size="icon" aria-label="Close" busy><ion-icon name="close" aria-hidden="true"></ion-icon></app-button>
        </div>
      </div>
    `),
  }),
};
