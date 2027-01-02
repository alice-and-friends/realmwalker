import {IonicModule} from '@ionic/angular/lazy';
import type {Meta, StoryObj} from '@storybook/angular';
import {moduleMetadata} from '@storybook/angular';
import {ButtonModule} from '../button/button.module';
import {StoryScreensModule} from '../button/story-screens';
import {ItemListModule} from '../item-list/item-list.module';
import {emeralds} from '../item-list/story-items';
import {FLOATING_OPTIONS, FloatingModalComponent, FloatingPosition} from './floating-modal.component';
import {ModalsModule} from './modals.module';
import {phones} from './story-modals';

const meta: Meta<FloatingModalComponent> = {
  title: 'Screens and Navigation/Modals/Floating Modal',
  component: FloatingModalComponent,
  tags: ['autodocs'],
  decorators: [moduleMetadata({imports: [ModalsModule, IonicModule, StoryScreensModule, ButtonModule, ItemListModule]})],
  parameters: {
    layout: 'fullscreen',
    docs: {description: {component: `
A framed box that floats over the screen you are on: \`<app-floating-modal heading="Split stack" (closed)="close()">\`, from \`ModalsModule\`. For one short message or question. Build a base, Event and Split stack in the game don't use it yet.

- **Frame:** always the same thin bronze line and rounded corners.
- **Position:** at the bottom or in the middle, whichever suits that modal. Open it with \`FLOATING_OPTIONS.bottom\` or \`FLOATING_OPTIONS.middle\`.
- **Size:** as tall as what is in it, and at most 360px wide. If it doesn't fit on the screen, the inside scrolls and the X stays.
- **Heading:** centered, with room for the X. A small line above it can say what kind of thing it is: \`above="Event"\`.
- **Buttons:** full ones below one another, with the main one on top.
- **Ways out:** the X, a tap outside, or Back on Android. They do the same as "Maybe later", "Cancel" or "Close".
- For a lot of content, use [Sheet](?path=/docs/screens-and-navigation-modals-sheet--docs) or [Full-screen Modal](?path=/docs/screens-and-navigation-modals-full-screen-modal--docs).
    `}},
  },
};

export default meta;
type Story = StoryObj<FloatingModalComponent>;

const picture = (src: string, color: string) => `<ion-icon color="${color}" src="${src}" style="display: block; margin: 12px auto; font-size: 60px"></ion-icon>`;

const base = `
  <app-floating-modal heading="Build your Home Base">
    ${picture('/assets/icon/location/base.svg', 'primary')}
    <p>You can select your current location as your home base.</p>
    <p>Your base is a safe place to store items and plays a vital role in quests. Make it count by placing it somewhere you spend a lot of time.</p>
    <div style="margin-top: 16px"><app-button>Establish base here</app-button><app-button kind="secondary">Maybe later</app-button></div>
  </app-floating-modal>`;

const event = `
  <app-floating-modal heading="Night time" above="Event">
    ${picture('/assets/icon/event/night-time.svg', 'dark')}
    <p class="quote-box" style="margin: 0 0 16px">The sun has set. Other monsters are out now.</p>
    <app-button>Close</app-button>
  </app-floating-modal>`;

const split = `
  <app-floating-modal heading="Split stack">
    <p>Split <strong>Small Emerald</strong> into two stacks?</p>
    <div style="display: flex; justify-content: center; align-items: flex-start; gap: 8px; margin: 16px 0; font-size: 56px">
      <app-item-icon [item]="item" [count]="7"></app-item-icon>
      <span style="font-size: 30px; line-height: 56px; color: #50c8ff">➜</span>
      <app-item-icon [item]="item" [count]="4"></app-item-icon>
      <div style="display: flex; flex-direction: column; align-items: center; gap: 8px">
        <app-item-icon [item]="item" [count]="0"></app-item-icon>
        <div style="display: flex; align-items: center; gap: 8px; --margin: 0; font-size: 20px">
          <app-button size="compact" kind="secondary">−</app-button><strong>3x</strong><app-button size="compact" kind="secondary">+</app-button>
        </div>
      </div>
    </div>
    <app-button>Split</app-button><app-button kind="secondary">Cancel</app-button>
  </app-floating-modal>`;

// Where Ionic puts it
const over = (screen: string, position: FloatingPosition, modal: string) => `
  <img src="/screens/${screen}.webp" alt="" style="display: block; width: 375px; height: 667px; filter: brightness(.68)">
  <div style="position: absolute; inset: 16px; display: flex; flex-direction: column; justify-content: ${position === 'bottom' ? 'flex-end' : 'center'}">${modal}</div>`;

export const Positions: Story = {
  name: 'At the bottom and in the middle',
  parameters: {docs: {description: {story: 'The game\'s three floating modals in the frame, each in the place it has today.'}}},
  render: () => ({props: {item: emeralds}, template: phones([
    ['Build a base: bottom', over('map', 'bottom', base)],
    ['Event: bottom', over('map', 'bottom', event)],
    ['Split stack: middle', over('character', 'middle', split)],
  ])}),
};

export const TryIt: Story = {
  name: 'Try it',
  parameters: {docs: {description: {story: 'Real ones, opened by Ionic. Best at phone size, by itself and not on this page.'}}},
  render: () => ({
    props: {classes: {bottom: [FLOATING_OPTIONS.bottom.cssClass].flat().join(' '), middle: FLOATING_OPTIONS.middle.cssClass}, open: ''},
    template: `
      <div style="padding: 16px">
        <app-button (click)="open = 'bottom'">Open at the bottom</app-button>
        <app-button (click)="open = 'middle'">Open in the middle</app-button>
      </div>
      @for (position of ['bottom', 'middle']; track position) {
        <ion-modal [class]="classes[position]" [isOpen]="open === position" (didDismiss)="open = ''">
          <ng-template>
            <app-floating-modal heading="Night time" above="Event" (closed)="open = ''">
              <p>Press the X or the button, or tap outside.</p>
              <app-button (click)="open = ''">Close</app-button>
            </app-floating-modal>
          </ng-template>
        </ion-modal>
      }`,
  }),
};
