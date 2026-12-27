import {IonicModule} from '@ionic/angular/lazy';
import type {Meta, StoryObj} from '@storybook/angular';
import {componentWrapperDecorator, moduleMetadata} from '@storybook/angular';
import {EndingModule} from '../ending/ending.module';
import {ButtonComponent} from './button.component';
import {ButtonModule} from './button.module';

// Ionic swaps these with the phone's theme. Fixed here, so that today's buttons look as on a dark phone on any computer.
const darkPhone = `
  --ion-color-dark: #f4f5f8; --ion-color-dark-contrast: #000000; --ion-color-dark-shade: #d7d8da; --ion-color-dark-tint: #f5f6f9;
  --ion-color-medium: #989aa2; --ion-color-medium-contrast: #000000; --ion-color-medium-shade: #86888f; --ion-color-medium-tint: #a2a4ab;
  --ion-color-light: #222428; --ion-color-light-contrast: #ffffff; --ion-color-light-shade: #1e2023; --ion-color-light-tint: #383a3e;
`;

const meta: Meta<ButtonComponent> = {
  title: 'Design System/Button',
  component: ButtonComponent,
  tags: ['autodocs'],
  decorators: [
    moduleMetadata({imports: [ButtonModule, EndingModule, IonicModule]}),
    componentWrapperDecorator(story => `
      <div style="${darkPhone} box-sizing: border-box; width: 375px; max-width: 100%; padding: 16px; background: #1e1e1e; color: #fff">${story}</div>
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

const columns = 'display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 12px; align-items: center';
const head = '<strong>Today</strong><strong>New</strong>';
const note = (text: string) => `<small style="grid-column: 1 / -1; margin-top: 8px; opacity: 0.7">${text}</small>`;
const compare = (rows: string) => ({template: `<div style="${columns}">${head}${rows}</div>`});

export const Playground: Story = {
  args: {kind: 'primary', size: 'full', disabled: false, busy: false, busyLabel: 'Equipping'},
  argTypes: {
    kind: {control: 'select', options: ['primary', 'secondary', 'destructive', 'success']},
    size: {control: 'select', options: ['full', 'compact', 'icon']},
  },
  render: args => ({
    props: args,
    template: `<button appButton [kind]="kind" [size]="size" [disabled]="disabled" [busy]="busy" [busyLabel]="busyLabel">Equip</button>`,
  }),
};

export const TodayAndNew: Story = {
  name: 'Today and new: full buttons',
  render: () => compare(`
    ${note('Main action')}
    <ion-button expand="block" color="dark">Journey onwards</ion-button>
    <button appButton>Journey onwards</button>
    ${note('Red')}
    <ion-button expand="block" color="danger"><ion-icon slot="start" src="/assets/icon/light-sabers.svg"></ion-icon>Battle!</ion-button>
    <button appButton kind="destructive"><ion-icon src="/assets/icon/light-sabers.svg" aria-hidden="true"></ion-icon>Battle!</button>
    ${note('Green')}
    <ion-button expand="block" color="success">Take all</ion-button>
    <button appButton kind="success">Take all</button>
    ${note('Second choice, which has three looks today')}
    <ion-button expand="block" color="medium" fill="outline">Cancel</ion-button>
    <button appButton kind="secondary">Cancel</button>
    <ion-button expand="block" color="dark" fill="outline"><ion-icon slot="start" src="/assets/icon/switch-weapon.svg"></ion-icon>Change</ion-button>
    <button appButton kind="secondary"><ion-icon src="/assets/icon/switch-weapon.svg" aria-hidden="true"></ion-icon>Change</button>
    <ion-button expand="block" color="light">Equip</ion-button>
    <button appButton kind="secondary">Equip</button>
  `),
};

export const TodayAndNewSmall: Story = {
  name: 'Today and new: small buttons',
  render: () => compare(`
    ${note('Minus and plus')}
    <div style="display: flex; align-items: center; gap: 8px">
      <ion-button size="small" color="medium" fill="outline" aria-label="One less">−</ion-button>
      <strong>3x</strong>
      <ion-button size="small" color="medium" fill="outline" aria-label="One more">+</ion-button>
    </div>
    <div style="display: flex; align-items: center; gap: 8px">
      <button appButton kind="secondary" size="compact" aria-label="One less">−</button>
      <strong style="min-width: 30px; text-align: center">3x</strong>
      <button appButton kind="secondary" size="compact" aria-label="One more">+</button>
    </div>
    ${note('In a row')}
    <div><ion-button size="small" color="dark">Buy</ion-button></div>
    <div><button appButton size="compact">Buy</button></div>
    <div><ion-button size="small" color="dark" fill="outline">Equip</ion-button></div>
    <div><button appButton kind="secondary" size="compact">Equip</button></div>
    ${note('Icon only')}
    <ion-buttons><ion-button color="medium" aria-label="Close"><ion-icon name="close"></ion-icon></ion-button></ion-buttons>
    <div><button appButton size="icon" aria-label="Close"><ion-icon name="close" aria-hidden="true"></ion-icon></button></div>
  `),
};

export const TodayAndNewStates: Story = {
  name: 'Today and new: disabled and busy',
  render: () => compare(`
    ${note('Disabled')}
    <ion-button expand="block" color="dark" disabled>Search</ion-button>
    <button appButton disabled>Search</button>
    <ion-button expand="block" color="medium" fill="outline" disabled>Cancel</ion-button>
    <button appButton kind="secondary" disabled>Cancel</button>
    ${note('Busy')}
    <ion-button expand="block" color="danger"><ion-spinner></ion-spinner></ion-button>
    <button appButton kind="destructive" busy busyLabel="Starting">Battle!</button>
    <ion-button expand="block" color="light" disabled>Equip</ion-button>
    <button appButton kind="secondary" busy busyLabel="Equipping">Equip</button>
  `),
};

// The ending screen brings its own button styles, so today's are shown in the real component
export const TodayEnding: Story = {
  name: 'Today: battle ending',
  render: () => ({template: `
    <div style="position: relative; height: 560px; overflow: hidden">
      <app-ending kind="over" size="small">
        <button footer type="button">Keep fighting</button>
        <button footer type="button" class="secondary">Abandon battle</button>
      </app-ending>
    </div>
  `}),
};

export const NewEnding: Story = {
  name: 'New: battle ending buttons',
  render: () => ({template: `
    <div style="display: grid; gap: 10px">
      <button appButton>Keep fighting</button>
      <button appButton kind="secondary">Abandon battle</button>
    </div>
  `}),
};

export const EveryState: Story = {
  render: () => ({
    props: {kinds: ['primary', 'secondary', 'destructive', 'success']},
    template: `
      <div style="display: grid; gap: 12px">
        <ng-container *ngFor="let kind of kinds">
          <button appButton [kind]="kind">{{kind}}</button>
          <div style="${columns}">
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
    `,
  }),
};
