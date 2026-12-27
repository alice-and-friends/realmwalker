import {IonicModule} from '@ionic/angular/lazy';
import type {Meta, StoryObj} from '@storybook/angular';
import {componentWrapperDecorator, moduleMetadata} from '@storybook/angular';
import {ItemListModule} from '../item-list/item-list.module';
import {emeralds, sunBlade, wornSword} from '../item-list/story-items';
import {ButtonComponent} from './button.component';
import {ButtonModule} from './button.module';
import {StoryScreen, StoryScreensModule} from './story-screens';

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
    {title: 'Item sheet', screen: 'sheet', space: '8px 20px', buttons: '<app-button>Equip</app-button>'},
    {title: 'Splitting a stack', screen: 'split', space: '8px 15.5px; --margin: 0', buttons: `
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px">
        <app-button kind="secondary">Cancel</app-button>
        <app-button>Split</app-button>
      </div>
    `},
  ]),
};

export const TodayAndNewSmall: Story = {
  name: 'Today and new: small buttons',
  render: () => compare([
    {title: 'Splitting a stack', screen: 'split', space: '12px 15.5px; --margin: 0', buttons: `
      <div style="display: grid; justify-items: center">${stepper}</div>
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
    {title: 'Busy: an item is being equipped', screen: 'busySheet', space: '8px 20px', buttons: '<app-button busy busyLabel="Equipping">Equip</app-button>'},
  ]),
};

const row = (item: string, name: string, line: string, button: string, mark = '') => `
  <ion-row class="rw-list-item">
    <ion-col size="auto"><app-item-icon [item]="${item}"></app-item-icon></ion-col>
    <ion-col><ion-label>${name}</ion-label>${mark}<p class="detail-line compact">${line}</p></ion-col>
    <ion-col size="auto">${button}</ion-col>
  </ion-row>`;
const list = (worn: string, bag: string, mark = '') => `
  <ion-grid class="rw-list">
    <h1 style="margin: 4px 0 8px">Wearing</h1>
    ${row('worn', 'Shortsword', 'Attack 8 · one-handed', worn, mark)}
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
const equipped = `
  <span style="display: inline-flex; align-items: center; gap: 4px; margin-left: 8px; padding: 1px 7px; border: 1px solid #e6c399; border-radius: 6px; color: #e6c399; font-size: 12px">
    <ion-icon name="checkmark-sharp" aria-hidden="true"></ion-icon>Equipped
  </span>`;

// Not decided yet. The rows are those of the character screen, written out here to try other buttons in them
export const EquipInTheList: Story = {
  name: 'Options: Equip in the inventory list',
  render: () => ({
    props: {worn: wornSword, blade: sunBlade, emeralds},
    template: `<div style="display: flex; flex-wrap: wrap; gap: 24px; padding: 16px 0 24px">
      ${[
        ['Before the inventory rework', before],
        ['Today', list(today('Unequip'), today('Equip'))],
        ['1. Unequip is filled, like a switch that is on', list(small('Unequip', 'primary'), small('Equip', 'secondary'))],
        ['2. Worn items are marked, the buttons stay quiet', list(small('Unequip', 'secondary'), small('Equip', 'secondary'), equipped)],
        ['3. Equip is filled, as on the item sheet', list(small('Unequip', 'secondary'), small('Equip', 'primary'))],
        ['4. Both: worn items are marked, and Equip is filled', list(small('Unequip', 'secondary'), small('Equip', 'primary'), equipped)],
        ['5. As before the rework, in the new design', list(small('✔ Equipped', 'primary'), small('Equip', 'secondary'))],
      ].map(([title, content]) => `<section><p style="margin: 0 16px 8px">${title}</p><app-story-screen>${content}</app-story-screen></section>`).join('')}
    </div>`,
  }),
};

// These screens bring their own button styles (ending.component.scss) and don't use the shared button yet
export const TodayBattleQuestions: Story = {
  name: 'Today and new: leaving a battle',
  render: () => ({template: [
    ['The app opens during a battle', 'unfinished', '<app-button>Continue</app-button><app-button kind="secondary">Abandon battle</app-button>'],
    ['After pressing Abandon battle', 'abandon', '<app-button>Keep fighting</app-button><app-button kind="secondary">Abandon battle</app-button>'],
  ].map(([title, screen, buttons]) => `
    <h2 style="margin: 0; padding: 24px 16px 0">${title}</h2>
    <div style="display: flex; flex-wrap: wrap; gap: 24px; padding: 16px 0">
      <section><p style="margin: 0 16px 8px">Today, every phone</p><app-story-screen screen="${screen}"></app-story-screen></section>
      <section><p style="margin: 0 16px 8px">New, every phone</p><app-story-screen><div style="padding: 8px 10px">${buttons}</div></app-story-screen></section>
    </div>
  `).join('')}),
};

// Ionic's full-width buttons at 80% opacity, text included (main-menu-page.component.scss)
export const Login: Story = {
  name: 'Today and new: login screen',
  render: () => ({template: [
    ['Before login', 'login', '<app-button seeThrough>Grant permissions</app-button><app-button seeThrough>Log in</app-button>'],
    ['Logged in', 'loggedIn', '<app-button seeThrough kind="destructive">Play now</app-button><app-button seeThrough>Log out</app-button>'],
  ].map(([title, screen, buttons]) => `
    <h2 style="margin: 0; padding: 24px 16px 0">${title}</h2>
    <div style="display: flex; flex-wrap: wrap; gap: 24px; padding: 16px 0">
      <section><p style="margin: 0 16px 8px">Today, Android</p><app-story-screen screen="${screen}"></app-story-screen></section>
      <section><p style="margin: 0 16px 8px">New, every phone</p><app-story-screen>
        <div style="box-sizing: border-box; height: 667px; padding: 426px 16px 0; --margin: 14px 0; background: url(/assets/strawberry-battlefield.png) 0 0/100% 100%">${buttons}</div>
      </app-story-screen></section>
    </div>
  `).join('')}),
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
