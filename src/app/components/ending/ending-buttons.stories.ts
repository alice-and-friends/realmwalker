import type {Meta, StoryObj} from '@storybook/angular';
import {moduleMetadata} from '@storybook/angular';
import {EndingModule} from './ending.module';

const meta: Meta = {
  title: 'Buttons/Battle Ending Actions',
  tags: ['autodocs'],
  decorators: [moduleMetadata({imports: [EndingModule]})],
  parameters: {
    layout: 'centered',
    docs: {description: {component: 'The native primary and secondary buttons styled by the battle ending screen. The footer keeps these actions at the bottom.'}},
  },
};

export default meta;
type Story = StoryObj;

const frame = (buttons: string) => ({template: `
  <div style="position: relative; width: 360px; height: 600px; max-width: 100%; overflow: hidden">
    <app-ending kind="over" size="small">
      ${buttons}
    </app-ending>
  </div>
`});

export const PrimaryAndSecondary: Story = {
  render: () => frame('<button footer type="button">Keep fighting</button><button footer type="button" class="secondary">Abandon battle</button>'),
};

export const DisabledDuringAction: Story = {
  render: () => frame('<button footer type="button" disabled>Leaving the battle</button><button footer type="button" class="secondary" disabled>Abandon battle</button>'),
};
