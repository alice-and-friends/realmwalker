import type {Meta, StoryObj} from '@storybook/angular';
import {componentWrapperDecorator, moduleMetadata} from '@storybook/angular';
import {UserService} from '../../services/user.service';
import {ItemListModule} from '../item-list/item-list.module';
import {emeralds} from '../item-list/story-items';
import {SplitStackComponent} from './split-stack.component';

const meta: Meta<SplitStackComponent> = {
  title: 'Items/Split Stack',
  component: SplitStackComponent,
  tags: ['autodocs'],
  decorators: [
    moduleMetadata({imports: [ItemListModule], providers: [{provide: UserService, useValue: {}}]}),
    componentWrapperDecorator(story => `<div style="width: 360px; max-width: 100%; background: #1e1e1e; color: white">${story}</div>`),
  ],
  args: {item: emeralds},
  parameters: {docs: {description: {component: 'Choose a quantity with stepper buttons, then confirm or cancel. The stepper disables each direction at its limit.'}}},
};

export default meta;
type Story = StoryObj<SplitStackComponent>;

export const SevenItems: Story = {};
export const TwoItems: Story = {args: {item: {...emeralds, quantity: 2}}};
