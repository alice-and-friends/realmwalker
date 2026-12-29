import {IonicModule} from '@ionic/angular/lazy';
import type {Meta, StoryObj} from '@storybook/angular';
import {componentWrapperDecorator, moduleMetadata} from '@storybook/angular';
import {StoryScreensModule} from '../button/story-screens';
import {ModalHeaderComponent} from './modal-header.component';

const meta: Meta<ModalHeaderComponent> = {
  title: 'Screens and Navigation/Modals/Modal Header',
  component: ModalHeaderComponent,
  tags: ['autodocs'],
  decorators: [
    moduleMetadata({imports: [StoryScreensModule, IonicModule]}),
    componentWrapperDecorator(story => `<app-story-screen><div class="padding-10" style="padding-bottom: 10px">${story}</div></app-story-screen>`),
  ],
  parameters: {
    docs: {description: {component: `
Who or what the player meets: a picture, a name, a line about it and what it says. \`<app-modal-header>\`, from \`HomePageModule\`.

It is the first thing in the content and scrolls with it. The bar above it, with the title and the X, belongs to [Sheet](?path=/docs/screens-and-navigation-modals-sheet--docs) and [Full-screen Modal](?path=/docs/screens-and-navigation-modals-full-screen-modal--docs).

- What is put inside comes beside the description, such as the player's gold at a shop.
- \`%user_name%\` in the quote becomes the player's name.
    `}},
  },
};

export default meta;
type Story = StoryObj<ModalHeaderComponent>;

export const Monster: Story = {args: {
  icon: '/assets/icon/monster/scorpion.svg', title: 'Scorpion', description: 'Level 7 beast',
  quote: 'Dangerous arachnids with a deadly sting in their tails, lurking in sandy and rocky terrains, waiting for unsuspecting prey.',
}};

export const NpcWithGold: Story = {
  name: 'NPC, with the player\'s gold',
  render: () => ({template: `
    <app-modal-header icon="/assets/icon/portrait/alchemist.svg" title="Bram" description="shopkeeper" quote="Oh, please come in, %user_name%. What do you need?">
      <ion-chip class="coin-icon" style="position: absolute; right: 0; bottom: -2px">
        <ion-icon src="/assets/icon/two-coins.svg"></ion-icon><ion-label>1,240</ion-label>
      </ion-chip>
    </app-modal-header>`}),
};

export const PlaceWithoutBorder: Story = {
  name: 'Place, without a border or quote',
  args: {icon: '/assets/icon/location/ley-line.svg', title: 'Ley Line', iconBorder: false},
};
