import {IonicModule} from '@ionic/angular/lazy';
import type {Meta, StoryObj} from '@storybook/angular';
import {componentWrapperDecorator, moduleMetadata} from '@storybook/angular';
import {ButtonComponent} from './button.component';
import {ButtonModule} from './button.module';
import {NewButtons, StoryScreen, StoryScreensModule} from './story-screens';

const meta: Meta<ButtonComponent> = {
  title: 'Design System/Button',
  component: ButtonComponent,
  tags: ['autodocs'],
  decorators: [
    moduleMetadata({imports: [ButtonModule, IonicModule, StoryScreensModule]}),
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
| Destructive | A fight, such as Battle. For deleting something, see the red buttons in the design rules | \`kind="destructive"\` |
| Success | Taking something, such as Take all | \`kind="success"\` |
| Brand | Play now, on the login screen. The game's red, not a warning | \`kind="brand"\` |
| Compact | Inside a row: minus, plus, Buy | \`size="compact"\`, with any kind |
| Icon only | Close and other lone icons | \`size="icon"\` and an \`aria-label\` |

- Full buttons are 36px tall, also when there is only one.
- Compact and icon buttons look small and take taps in 48px, so keep their centers at least 48px apart.
- Buttons have a margin of 4px above and below, and 2px beside them. A screen that sets its own spaces takes it away with \`--margin: 0\`.
- On a picture, add \`seeThrough\`: the background lets 20% through, the text stays sharp.
- While something is on its way: \`[busy]="equipping" busyLabel="Equipping"\`. The button looks disabled then, with a spinner, and can't be pressed.
- Don't set colors, heights or corners in a screen.

**Build from this table.** The game's screens still have the old buttons, so don't copy theirs, nor the "Today" side below. The new buttons on the "New" side are only there to look at: pressing them does nothing.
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
const close: NewButtons = {close: {size: 'icon', name: 'Close'}};

export const Playground: Story = {
  args: {kind: 'primary', size: 'full', disabled: false, busy: false, busyLabel: 'Equipping'},
  argTypes: {
    kind: {control: 'select', options: ['primary', 'secondary', 'destructive', 'success', 'brand']},
    size: {control: 'select', options: ['full', 'compact', 'icon']},
  },
  render: args => ({
    props: args,
    template: phone(`<app-button [kind]="kind" [size]="size" [disabled]="disabled" [busy]="busy" [busyLabel]="busyLabel">Equip</app-button>`),
  }),
};

const x = '<ion-icon name="close" aria-hidden="true"></ion-icon>';
const swords = '<ion-icon slot="start" src="/assets/icon/light-sabers.svg" aria-hidden="true"></ion-icon>';
const states = (normal: string, pressed: string, disabled: string, busy: string) => `
  <div style="display: grid; grid-template-columns: repeat(4, 1fr); align-items: center">
    <div>${normal}</div><div class="pressed">${pressed}</div><div>${disabled}</div><div>${busy}</div>
  </div>`;
const names = `<div style="font-size: 12px; opacity: .7; text-align: center">${
  states('Normal', 'Pressed', 'Disabled', 'Busy')}</div>`;

export const EveryState: Story = {
  // Ionic's own class while a finger is on the button
  play: ({canvasElement}) => canvasElement.querySelectorAll('.pressed ion-button').forEach(button => button.classList.add('ion-activated')),
  parameters: {docs: {story: {autoplay: true}, description: {story: 'On a real press, a ripple also spreads from the finger.'}}},
  render: () => ({
    props: {kinds: ['primary', 'secondary', 'destructive', 'success', 'brand']},
    template: phone(`
      <h2 style="margin: 0 0 8px; font-size: 18px">Full</h2>
      <ng-container *ngFor="let kind of kinds">
        <app-button [kind]="kind">{{kind}}</app-button>
        <div style="display: grid; grid-template-columns: repeat(3, 1fr)">
          <app-button class="pressed" [kind]="kind">Pressed</app-button>
          <app-button [kind]="kind" disabled>Disabled</app-button>
          <app-button [kind]="kind" busy busyLabel="Busy">Sell</app-button>
        </div>
      </ng-container>

      <h2 style="margin: 24px 0 8px; font-size: 18px">With an icon</h2>
      <ng-container *ngFor="let kind of kinds">
        <app-button [kind]="kind">${swords}{{kind}}</app-button>
      </ng-container>
      <div style="display: grid; grid-template-columns: 1fr 1fr">
        <app-button class="pressed" kind="destructive">${swords}Pressed</app-button>
        <app-button kind="destructive" disabled>${swords}Disabled</app-button>
        <app-button kind="destructive" busy busyLabel="Busy">${swords}Battle!</app-button>
      </div>

      <div style="text-align: center">
        <h2 style="margin: 24px 0 8px; font-size: 18px; text-align: left">Icon only</h2>
        ${names}
        ${states(
          `<app-button size="icon" aria-label="Close">${x}</app-button>`,
          `<app-button size="icon" aria-label="Close">${x}</app-button>`,
          `<app-button size="icon" aria-label="Close" disabled>${x}</app-button>`,
          `<app-button size="icon" aria-label="Close" busy>${x}</app-button>`)}

        <h2 style="margin: 24px 0 8px; font-size: 18px; text-align: left">Compact</h2>
        ${names}
        <ng-container *ngFor="let kind of kinds">
          ${states(
            '<app-button size="compact" [kind]="kind">Sell</app-button>',
            '<app-button size="compact" [kind]="kind">Sell</app-button>',
            '<app-button size="compact" [kind]="kind" disabled>Sell</app-button>',
            '<app-button size="compact" [kind]="kind" busy>Sell</app-button>')}
        </ng-container>
      </div>
    `),
  }),
};

// Each of these screens is in one place. Not here yet: death, settings, base building and storage, runestone, ley line, event,
// the battle itself, no answer, searching a battle site, and the round buttons on the map

export const TodayAndNew: Story = {
  name: 'Today and new: places on the map',
  render: () => compare([
    {title: 'Monster', screen: 'dungeon', buttons: {'Change equipment': {kind: 'secondary'}, 'Battle!': {kind: 'destructive'}}},
    {title: 'Monster, the battle starts', screen: 'busyDungeon', buttons: {
      'Change equipment': {kind: 'secondary'}, '': {kind: 'destructive', busy: true, busyLabel: 'Starting'},
    }},
    {title: 'Battle site', screen: 'site', buttons: {'Journey onwards': {}}},
    {title: 'Landmark', screen: 'renewable', buttons: {...close, 'Take all': {kind: 'success'}, 'No thanks': {kind: 'secondary'}}},
  ]),
};

export const TodayAndNewItems: Story = {
  name: 'Today and new: items and shop',
  render: () => compare([
    // The button in the list shows whether an item is worn, which no other button does: see the design rules
    {title: 'Character', screen: 'character', buttons: {
      ...close, Unequip: {size: 'compact', label: '✔ Equipped'}, Equip: {kind: 'secondary', size: 'compact'},
    }},
    {title: 'Item sheet', screen: 'sheet', buttons: {Equip: {}}},
    {title: 'Item sheet, the item is being equipped', screen: 'busySheet', buttons: {Equip: {busy: true, busyLabel: 'Equipping'}}},
    {title: 'Splitting a stack', screen: 'split', buttons: {...stepper, Cancel: {kind: 'secondary'}, Split: {}}},
    {title: 'Selling', screen: 'sell', buttons: {...close, ...stepper, 'Sell 1 for 50 gold': {size: 'compact'}}},
    {title: 'Buying', screen: 'buy', buttons: {...close, Buy: {size: 'compact'}}},
  ]),
};

// Today these screens bring their own button styles (ending.component.scss)
export const TodayBattleQuestions: Story = {
  name: 'Today and new: leaving a battle',
  render: () => compare([
    {title: 'The app opens during a battle', screen: 'unfinished', buttons: {Continue: {}, 'Abandon battle': {kind: 'secondary'}}},
    {title: 'After pressing Abandon battle', screen: 'abandon', buttons: {'Keep fighting': {}, 'Abandon battle': {kind: 'secondary'}}},
    {title: 'The battle is being abandoned', screen: 'busyAbandon', buttons: {
      'Keep fighting': {}, 'Leaving the battle': {kind: 'secondary', busy: true, busyLabel: 'Leaving the battle'},
    }},
  ], 'Today, every phone'),
};

// Today: Ionic's full-width buttons at 80% opacity, text included (main-menu-page.component.scss)
export const Login: Story = {
  name: 'Today and new: login screen',
  render: () => compare([
    {title: 'Before login', screen: 'login', buttons: {'Grant permissions': {seeThrough: true}, 'Log in': {seeThrough: true}}},
    {title: 'Logged in', screen: 'loggedIn', buttons: {'Play now': {seeThrough: true, kind: 'brand'}, 'Log out': {seeThrough: true}}},
  ]),
};
