import type {Meta, StoryObj} from '@storybook/angular';
import {componentWrapperDecorator, moduleMetadata} from '@storybook/angular';
import {UserService} from '../../services/user.service';
import {ItemListComponent} from './item-list.component';
import {ItemListModule} from './item-list.module';
import {scorpionTail, sunBlade, sword} from './story-items';

const meta: Meta<ItemListComponent> = {
  title: 'Items/Loot List',
  component: ItemListComponent,
  tags: ['autodocs'],
  decorators: [
    moduleMetadata({imports: [ItemListModule], providers: [{provide: UserService, useValue: {}}]}),
    componentWrapperDecorator(story => `<div style="width: 360px; max-width: 100%; padding: 16px; background: #1e1e1e; color: white">${story}</div>`),
  ],
  args: {items: [sunBlade, sword, scorpionTail], gold: 1240},
  parameters: {docs: {description: {component: 'Items found after a battle or search. Gold appears first, followed by item rows with rarity, type, and bonuses.'}}},
};

export default meta;
type Story = StoryObj<ItemListComponent>;

export const MixedLoot: Story = {};
export const ItemsOnly: Story = {args: {gold: 0}};
export const GoldOnly: Story = {args: {items: [], gold: 1}};
export const RepeatedItems: Story = {
  args: {items: [scorpionTail, scorpionTail, scorpionTail], gold: 0},
  parameters: {docs: {description: {story: 'Loot has one row per item, also for items that stack. They become one stack in the bag: see **Item Icon / Stack Count**, **Item Sheet / Stack Actions** and **Split Stack**.'}}},
};
export const Empty: Story = {args: {items: [], gold: 0}};
