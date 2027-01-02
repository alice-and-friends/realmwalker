import {IonicModule} from '@ionic/angular/lazy';
import type {Meta, StoryObj} from '@storybook/angular';
import {moduleMetadata} from '@storybook/angular';
import {StoryScreensModule} from '../button/story-screens';
import {CloseButtonComponent} from './close-button.component';
import {ModalsModule} from './modals.module';

const meta: Meta<CloseButtonComponent> = {
  title: 'Screens and Navigation/Modals/Close Button',
  component: CloseButtonComponent,
  tags: ['autodocs'],
  decorators: [moduleMetadata({imports: [ModalsModule, IonicModule, StoryScreensModule]})],
  parameters: {
    layout: 'fullscreen',
    docs: {description: {component: `
The X that closes something: \`<app-close-button (click)="close()">\`, from \`ModalsModule\`. [Sheet](?path=/docs/screens-and-navigation-modals-sheet--docs) and [Full-screen Modal](?path=/docs/screens-and-navigation-modals-full-screen-modal--docs) already have it. Use it by itself in other headers, such as the settings drawer's, and in the corner of a modal without one: the item sheet and the event popup.

- Screen readers say "Close, button". The label is built in, so a screen doesn't set one.
- It looks small and takes taps in 48px.
    `}},
  },
};

export default meta;

export const InAHeader: StoryObj<CloseButtonComponent> = {
  name: 'In a header',
  render: () => ({template: `
    <app-story-screen>
      <ion-toolbar>
        <ion-title slot="start">Settings</ion-title>
        <ion-buttons slot="end"><app-close-button></app-close-button></ion-buttons>
      </ion-toolbar>
    </app-story-screen>`}),
};

export const WithoutABar: StoryObj<CloseButtonComponent> = {
  name: 'Without a bar',
  parameters: {docs: {description: {story: 'The item sheet and the event popup have no bar with a title. The X sits in their top right corner.'}}},
  render: () => ({template: `
    <div style="display: flex; flex-wrap: wrap; align-items: flex-start; gap: 24px; padding: 24px">
      <app-story-screen screen="sheet"></app-story-screen>
      <app-story-screen screen="event" style="--ion-background-color: #222428"></app-story-screen>
    </div>`}),
};
