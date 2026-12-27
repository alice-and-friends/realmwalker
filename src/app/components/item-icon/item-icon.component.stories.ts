import type {Meta, StoryObj} from '@storybook/angular';
import {componentWrapperDecorator, moduleMetadata} from '@storybook/angular';
import {UserService} from '../../services/user.service';
import {ItemListModule} from '../item-list/item-list.module';
import {emeralds, sunBlade} from '../item-list/story-items';
import {ItemIconComponent} from './item-icon.component';

const frames = (itemFrames: string) => moduleMetadata({
  providers: [{provide: UserService, useValue: {activeUser: {preferences: {itemFrames}}}}],
});

const meta: Meta<ItemIconComponent> = {
  title: 'Items/Item Icon',
  component: ItemIconComponent,
  tags: ['autodocs'],
  decorators: [
    moduleMetadata({imports: [ItemListModule]}),
    componentWrapperDecorator(story => `<div style="font-size: 56px; padding: 20px">${story}</div>`),
  ],
  args: {item: sunBlade},
  parameters: {docs: {description: {component: 'Inventory icon with the player’s frame preference and an optional stack count.'}}},
};

export default meta;
type Story = StoryObj<ItemIconComponent>;

export const NoFrame: Story = {decorators: [frames('None')]};
export const PlainFrame: Story = {decorators: [frames('Plain')]};
export const RarityFrame: Story = {decorators: [frames('Rarity')]};
export const StackCount: Story = {args: {item: emeralds}, decorators: [frames('Rarity')]};
export const ExplicitCount: Story = {args: {item: emeralds, count: 1}, decorators: [frames('Rarity')]};
