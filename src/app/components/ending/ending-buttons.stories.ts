import type {Meta, StoryObj} from '@storybook/angular';
import {moduleMetadata} from '@storybook/angular';
import {StoryScreensModule} from '../button/story-screens';

const meta: Meta = {
  title: 'Buttons/Battle Ending Actions',
  tags: ['autodocs'],
  decorators: [moduleMetadata({imports: [StoryScreensModule]})],
  parameters: {
    layout: 'centered',
    docs: {description: {component: 'The question the game asks before it abandons a battle, with the native buttons that the ending screens style. The footer keeps these actions at the bottom.'}},
  },
};

export default meta;
type Story = StoryObj;

export const PrimaryAndSecondary: Story = {render: () => ({template: '<app-story-screen screen="abandon"></app-story-screen>'})};

export const DisabledDuringAction: Story = {render: () => ({template: '<app-story-screen screen="busyAbandon"></app-story-screen>'})};
