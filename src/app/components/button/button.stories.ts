import {IonicModule} from '@ionic/angular/lazy';
import type {Meta, StoryObj} from '@storybook/angular';
import {componentWrapperDecorator, moduleMetadata} from '@storybook/angular';
import {ItemListModule} from '../item-list/item-list.module';
import {emeralds, sunBlade, wornSword} from '../item-list/story-items';
import {ButtonComponent} from './button.component';
import {ButtonModule} from './button.module';
import {NewButtons, StoryScreen, StoryScreensModule} from './story-screens';

const meta: Meta<ButtonComponent> = {
  title: 'Design System/Button',
  component: ButtonComponent,
  tags: ['autodocs'],
  decorators: [
    moduleMetadata({imports: [ButtonModule, IonicModule, ItemListModule, StoryScreensModule]}),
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
- On a picture, add \`seeThrough\`: the background lets 20% through, the text stays sharp.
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
  buttons: NewButtons;
}

// The game's real screen as on Android, and the same screen with the new buttons
const compare = (rows: Comparison[], today = 'Today, Android') => ({
  props: {rows},
  template: rows.map(({title, screen}, index) => `
    <h2 style="margin: 0; padding: 24px 16px 0">${title}</h2>
    <div style="display: flex; flex-wrap: wrap; align-items: flex-start; gap: 16px 24px; padding: 12px 0 8px">
      <section><p style="margin: 0 16px 8px">${today}</p><app-story-screen screen="${screen}"></app-story-screen></section>
      <section><p style="margin: 0 16px 8px">New, every phone</p><app-story-screen screen="${screen}" [newButtons]="rows[${index}].buttons"></app-story-screen></section>
    </div>
  `).join(''),
});
const stepper: NewButtons = {
  '−': {kind: 'secondary', size: 'compact', name: 'One less'}, '+': {kind: 'secondary', size: 'compact', name: 'One more'},
};
const split: NewButtons = {...stepper, Cancel: {kind: 'secondary'}, Split: {}};
const close: NewButtons = {close: {size: 'icon', name: 'Close'}};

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
    {title: 'Monster', screen: 'dungeon', buttons: {'Change equipment': {kind: 'secondary'}, 'Battle!': {kind: 'destructive'}}},
    {title: 'Battle site', screen: 'site', buttons: {'Journey onwards': {}}},
    {title: 'Landmark', screen: 'renewable', buttons: {'Take all': {kind: 'success'}, 'No thanks': {kind: 'secondary'}}},
    {title: 'Item sheet', screen: 'sheet', buttons: {Equip: {}}},
    {title: 'Splitting a stack', screen: 'split', buttons: split},
  ]),
};

export const TodayAndNewSmall: Story = {
  name: 'Today and new: small buttons',
  render: () => compare([
    {title: 'Splitting a stack', screen: 'split', buttons: split},
    {title: 'Selling', screen: 'sell', buttons: {...close, ...stepper, 'Sell 1 for 50 gold': {size: 'compact'}}},
    {title: 'Buying', screen: 'buy', buttons: {...close, Buy: {size: 'compact'}}},
    {title: 'Character', screen: 'character', buttons: {
      ...close, Unequip: {size: 'compact', label: '✔ Equipped'}, Equip: {kind: 'secondary', size: 'compact'},
    }},
  ]),
};

export const TodayAndNewStates: Story = {
  name: 'Today and new: disabled and busy',
  render: () => compare([
    {title: 'Busy: a battle starts', screen: 'busyDungeon', buttons: {
      'Change equipment': {kind: 'secondary'}, '': {kind: 'destructive', busy: true, busyLabel: 'Starting'},
    }},
    {title: 'Busy: an item is being equipped', screen: 'busySheet', buttons: {Equip: {busy: true, busyLabel: 'Equipping'}}},
  ]),
};

const row = (item: string, name: string, line: string, button: string) => `
  <ion-row class="rw-list-item">
    <ion-col size="auto"><app-item-icon [item]="${item}"></app-item-icon></ion-col>
    <ion-col><ion-label>${name}</ion-label><p class="detail-line compact">${line}</p></ion-col>
    <ion-col size="auto">${button}</ion-col>
  </ion-row>`;
const list = (worn: string, bag: string) => `
  <ion-grid class="rw-list">
    <h1 style="margin: 4px 0 8px">Wearing</h1>
    ${row('worn', 'Shortsword', 'Attack 8 · one-handed', worn)}
    <h2 style="margin: 20px 0 8px; font-size: 1.1em">In your bag</h2>
    ${row('blade', 'Sun Blade', 'Attack 14 · one-handed', bag)}
    ${row('emeralds', 'Small Emerald', 'rare valuable', '')}
  </ion-grid>`;
const small = (label: string, kind: string) => `<app-button size="compact" kind="${kind}">${label}</app-button>`;
const today = (label: string) => `<ion-button size="small" color="dark" fill="outline">${label}</ion-button>`;
// The list until 27 December 2026 (9526824): one list, and the button showed whether an item was worn
const before = `
  <ion-grid class="rw-list">
    <h1 style="margin: 4px 0 8px">Inventory</h1>
    ${row('worn', 'Shortsword', 'common weapon, one-handed', '<ion-button size="small" color="dark" fill="solid">✔ Equipped</ion-button>')}
    ${row('blade', 'Sun Blade', 'legendary weapon, one-handed', today('Equip'))}
    ${row('emeralds', 'Small Emerald', 'rare valuable', '')}
  </ion-grid>`;
// The rows are those of the character screen, written out here to show other buttons in them.
// The button shows whether an item is worn, which other buttons don't do: see the design rules
export const EquipInTheList: Story = {
  name: 'Today and new: Equip in the inventory list',
  render: () => ({
    props: {worn: wornSword, blade: sunBlade, emeralds},
    template: `<div style="display: flex; flex-wrap: wrap; gap: 24px; padding: 16px 0 24px">
      ${[
        ['Before the inventory rework', before],
        ['Today', list(today('Unequip'), today('Equip'))],
        ['New: the button shows what you wear', list(small('✔ Equipped', 'primary'), small('Equip', 'secondary'))],
      ].map(([title, content]) => `<section><p style="margin: 0 16px 8px">${title}</p><app-story-screen>${content}</app-story-screen></section>`).join('')}
    </div>`,
  }),
};

// These screens bring their own button styles (ending.component.scss) and don't use the shared button yet
export const TodayBattleQuestions: Story = {
  name: 'Today and new: leaving a battle',
  render: () => compare([
    {title: 'The app opens during a battle', screen: 'unfinished', buttons: {Continue: {}, 'Abandon battle': {kind: 'secondary'}}},
    {title: 'After pressing Abandon battle', screen: 'abandon', buttons: {'Keep fighting': {}, 'Abandon battle': {kind: 'secondary'}}},
  ], 'Today, every phone'),
};

// Ionic's full-width buttons at 80% opacity, text included (main-menu-page.component.scss)
export const Login: Story = {
  name: 'Today and new: login screen',
  render: () => compare([
    {title: 'Before login', screen: 'login', buttons: {'Grant permissions': {seeThrough: true}, 'Log in': {seeThrough: true}}},
    {title: 'Logged in', screen: 'loggedIn', buttons: {'Play now': {seeThrough: true, kind: 'destructive'}, 'Log out': {seeThrough: true}}},
  ]),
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
