import type {Meta, StoryObj} from '@storybook/angular';
import {moduleMetadata} from '@storybook/angular';
import {IonicModule} from '@ionic/angular/lazy';
import {ButtonModule} from '../button/button.module';
import {StoryScreensModule} from '../button/story-screens';
import {ItemListModule} from '../item-list/item-list.module';
import {emeralds} from '../item-list/story-items';
import {ModalsModule} from './modals.module';

// DRAFT for RW-55: three looks to choose from. Nothing in the game uses this. Once Alice has chosen, the chosen one becomes a component.

const meta: Meta = {
  title: 'Screens and Navigation/Modals/Floating Modal (draft)',
  decorators: [moduleMetadata({imports: [ModalsModule, IonicModule, StoryScreensModule, ButtonModule, ItemListModule]})],
  parameters: {layout: 'fullscreen'},
};

export default meta;

const styles = `
  <style>
    .fm-phones { display: flex; flex-wrap: wrap; gap: 24px; padding: 24px; color: #fff }
    .fm-phones h2 { margin: 0 0 12px; font-size: 18px }
    .fm-phone { position: relative; display: flex; justify-content: center; height: 667px }
    .fm-phone > img { position: absolute; inset: 0; width: 375px; height: 667px; filter: brightness(.68) }
    .fm { position: relative; box-sizing: border-box; width: calc(100% - 32px); max-width: 360px; padding: 20px 16px 16px; text-align: center }
    .fm > app-close-button { position: absolute; top: 8px; right: 8px }
    .fm h1 { margin: 0; padding: 0 30px; font-size: 22px; line-height: 1.2 }
    .fm small { display: block; margin-bottom: 2px; font-size: 65%; text-transform: uppercase }
    .fm .picture { display: block; margin: 12px auto; font-size: 60px }
    .fm .buttons { margin-top: 16px }
    .fm .side { display: flex; gap: 8px; --button-gap: 0 }
    .fm .side app-button { flex: 1 }
    .fm .stacks { display: flex; justify-content: center; align-items: flex-start; gap: 8px; margin-top: 16px }
    .fm .stacks app-item-icon { font-size: 56px }
    .fm .arrow { font-size: 30px; line-height: 56px; color: #50c8ff }
    .fm .new { display: flex; flex-direction: column; align-items: center; gap: 8px }
    .fm .stepper { display: flex; align-items: center; gap: 8px; --margin: 0 }
    .fm .stepper strong { min-width: 30px; font-size: 20px }
    .bottom .fm { align-self: flex-end; margin-bottom: 16px }
    .center .fm { align-self: center }
    .plain .fm { background: #222428; box-shadow: 1px 2px 5px 1px rgba(0, 0, 0, .5) }
    .framed .fm { background: #121212; border: 1px solid #6b5a43; border-radius: 8px }
  </style>`;

const base = `
  <h1>Build your Home Base</h1>
  <ion-icon class="picture" color="primary" src="/assets/icon/location/base.svg"></ion-icon>
  <p>You can select your current location as your home base.</p>
  <p>Your base is a safe place to store items and plays a vital role in quests. Make it count by placing it somewhere you spend a lot of time.</p>
  <div class="buttons"><app-button>Establish base here</app-button><app-button kind="secondary">Maybe later</app-button></div>`;

const event = `
  <small>Event</small>
  <h1>Night of the wolves</h1>
  <ion-icon class="picture" color="dark" src="/assets/icon/event/night-time.svg"></ion-icon>
  <p class="quote-box" style="margin: 0">More beasts roam the realm tonight.</p>
  <div class="buttons"><app-button>Close</app-button></div>`;

const split = (buttons: string) => `
  <h1>Split stack</h1>
  <p>Split <strong>Small Emerald</strong> into two stacks?</p>
  <div class="stacks">
    <app-item-icon [item]="item" [count]="7"></app-item-icon><span class="arrow">➜</span><app-item-icon [item]="item" [count]="4"></app-item-icon>
    <div class="new">
      <app-item-icon [item]="item" [count]="0"></app-item-icon>
      <div class="stepper"><app-button size="compact" kind="secondary">−</app-button><strong>3x</strong><app-button size="compact" kind="secondary">+</app-button></div>
    </div>
  </div>
  ${buttons}`;
const stacked = '<div class="buttons"><app-button>Split</app-button><app-button kind="secondary">Cancel</app-button></div>';

const phone = (name: string, screen: string, look: string, content: string) => `
  <section>
    <h2>${name}</h2>
    <app-story-screen><div class="fm-phone ${look}">
      <img src="/screens/${screen}.webp" alt="">
      <div class="fm"><app-close-button></app-close-button>${content}</div>
    </div></app-story-screen>
  </section>`;

const option = (look: string, story: string): StoryObj => ({
  parameters: {docs: {description: {story}}},
  render: () => ({props: {item: emeralds}, template: `${styles}<div class="fm-phones">
    ${phone('Build a base', 'map', look, base)}${phone('Event', 'map', look, event)}${phone('Split stack', 'character', look, split(stacked))}
  </div>`}),
});

const picture = (name: string, id: string) => `<section><h2>${name}</h2><img src="/screens/${id}.webp" alt="" style="display: block; width: 375px"></section>`;

export const Today: StoryObj = {
  name: '0. Today',
  render: () => ({template: `${styles}<div class="fm-phones">${picture('Build a base', 'construction')}${picture('Event', 'event')}${picture('Split stack', 'split-stack')}</div>`}),
};
export const A = {name: 'A. Bottom, plain', ...option('bottom plain', 'The look of Build a base and Event today. Split stack changes to it.')};
export const B = {name: 'B. Middle, framed', ...option('center framed', 'The look of Split stack today. Build a base and Event change to it.')};
export const C = {name: 'C. Bottom, framed', ...option('bottom framed', 'The place of Build a base and Event, with the frame of Split stack.')};
