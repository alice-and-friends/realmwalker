import {IonicModule} from '@ionic/angular/lazy';
import type {Meta, StoryObj} from '@storybook/angular';
import {componentWrapperDecorator, moduleMetadata} from '@storybook/angular';
import {ButtonComponent} from './button.component';
import {ButtonModule} from './button.module';
import {StoryScreen, StoryScreensModule} from './story-screens';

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
The one button of the game: \`<app-button>\`, from \`ButtonModule\`. The game's screens use it. It is Ionic's button as on Android, the same on every phone, with its own corners and secondary color.

| Role | Use it for | Write |
|---|---|---|
| Primary | The main thing to do on a screen | \`<app-button>\` |
| Secondary | Everything else, such as Cancel | \`kind="secondary"\` |
| RealmWalker brand | Play and fight: Play now, Battle! | \`kind="realmwalker-brand"\` |
| Destructive | Deleting something. Looks the same as the brand for now | \`kind="destructive"\` |
| Success | Taking something, such as Take all | \`kind="success"\` |
| Compact | Inside a row: minus, plus, Buy | \`size="compact"\`, with any kind |
| Icon only | Close and other lone icons | \`size="icon"\` and an \`aria-label\` |

- Full buttons are 36px tall, also when there is only one.
- Compact and icon buttons look small and take taps in 48px, so keep their centers at least 48px apart.
- Full buttons below one another have 12px between them. The button does that itself, so put them right after each other and don't add a space in a screen. Side by side, the screen sets \`--button-gap: 0\` and its own \`gap\`.
- A full button has no margin of its own: it is as wide as what is above it. The screen's padding decides how wide that is.
- Compact and icon buttons have a margin of 4px above and below, and 2px beside them. A screen that sets its own spaces takes it away with \`--margin: 0\`.
- On a picture, add \`seeThrough\`: the background lets 20% through, the text stays sharp.
- While something is on its way: \`[busy]="equipping" busyLabel="Equipping"\`. The button looks disabled then, with a spinner, and can't be pressed.
- In light mode the main button is dark and the secondary one light gray. A screen that is dark in light mode too includes \`dark-buttons\` (\`src/theme/dark-buttons.scss\`). The stories show dark mode.
- Don't set colors, heights or corners in a screen.

**Build from this table.** A few buttons in the game are something else on purpose: the menu bar and the round buttons on the map, the moves, the top row and "Tap to skip ahead" in a battle, and the text "Close" in some headers.
    `}},
  },
};

export default meta;
type Story = StoryObj<ButtonComponent>;

const phone = (content: string) => `<app-story-screen><div style="padding: 16px">${content}</div></app-story-screen>`;

// The game's real screens, as on Android
const inTheGame = (rows: [title: string, screen: StoryScreen][]) => ({template: `
  <div style="display: flex; flex-wrap: wrap; align-items: flex-start; gap: 8px 24px; padding-bottom: 24px">
    ${rows.map(([title, screen]) => `
      <section>
        <h2 style="margin: 0; padding: 24px 16px 12px; font-size: 18px">${title}</h2>
        <app-story-screen screen="${screen}"></app-story-screen>
      </section>
    `).join('')}
  </div>
`});

export const Playground: Story = {
  args: {kind: 'primary', size: 'full', disabled: false, busy: false, busyLabel: 'Equipping'},
  argTypes: {
    kind: {control: 'select', options: ['primary', 'secondary', 'realmwalker-brand', 'destructive', 'success']},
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
    props: {kinds: ['primary', 'secondary', 'realmwalker-brand', 'destructive', 'success']},
    template: phone(`
      <h2 style="margin: 0 0 8px; font-size: 18px">Full</h2>
      <ng-container *ngFor="let kind of kinds">
        <app-button [kind]="kind">{{kind}}</app-button>
        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; --button-gap: 0; margin: 8px 0 24px">
          <app-button class="pressed" [kind]="kind">Pressed</app-button>
          <app-button [kind]="kind" disabled>Disabled</app-button>
          <app-button [kind]="kind" busy busyLabel="Busy">Sell</app-button>
        </div>
      </ng-container>

      <h2 style="margin: 24px 0 8px; font-size: 18px">With an icon</h2>
      <ng-container *ngFor="let kind of kinds">
        <app-button [kind]="kind">${swords}{{kind}}</app-button>
      </ng-container>
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; --button-gap: 0; margin: 12px 0">
        <app-button class="pressed" kind="realmwalker-brand">${swords}Pressed</app-button>
        <app-button kind="realmwalker-brand" disabled>${swords}Disabled</app-button>
        <app-button kind="realmwalker-brand" busy busyLabel="Busy">${swords}Battle!</app-button>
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

// Some of the game's screens, each in one place. The others are left out on purpose: see the design rules

export const InTheGamePlaces: Story = {
  name: 'In the game: places on the map',
  render: () => inTheGame([
    ['Monster', 'dungeon'], ['Monster, the battle starts', 'busyDungeon'], ['Battle site', 'site'], ['Landmark', 'renewable'],
  ]),
};

export const InTheGameItems: Story = {
  name: 'In the game: items and shop',
  render: () => inTheGame([
    // The button in the list shows whether an item is worn, which no other button does: see the design rules
    ['Character', 'character'],
    ['Item sheet', 'sheet'], ['Item sheet, the item is being equipped', 'busySheet'],
    ['Splitting a stack', 'split'], ['Selling', 'sell'], ['Buying', 'buy'],
  ]),
};

export const InTheGameLeavingABattle: Story = {
  name: 'In the game: leaving a battle',
  render: () => inTheGame([
    ['The app opens during a battle', 'unfinished'], ['After pressing Abandon battle', 'abandon'], ['The battle is being abandoned', 'busyAbandon'],
  ]),
};

export const InTheGameLogin: Story = {
  name: 'In the game: login screen',
  render: () => inTheGame([['Before login', 'login'], ['Logged in', 'loggedIn']]),
};
