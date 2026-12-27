import type {Meta, StoryObj} from '@storybook/angular';
import {componentWrapperDecorator, moduleMetadata} from '@storybook/angular';
import {InventoryItem} from '../../models/inventory-item';
import {UserService} from '../../services/user.service';
import {ItemListModule} from '../item-list/item-list.module';
import {emeralds, otherEmeralds, sunBlade, wornSword} from '../item-list/story-items';
import {ItemSheetComponent} from './item-sheet.component';

const meta: Meta<ItemSheetComponent> = {
  title: 'Items/Item Sheet',
  component: ItemSheetComponent,
  tags: ['autodocs'],
  decorators: [
    moduleMetadata({imports: [ItemListModule], providers: [{provide: UserService, useValue: {}}]}),
    componentWrapperDecorator(story => `<div style="width: 360px; max-width: 100%; background: #1e1e1e; color: white">${story}</div>`),
  ],
  args: {item: sunBlade, worn: [wornSword], otherStacks: [], busy: false},
  parameters: {docs: {description: {component: 'Item details and available actions. Equipment comparisons and stack actions come from the same component used in inventory.'}}},
};

export default meta;
type Story = StoryObj<ItemSheetComponent>;

export const EquipmentComparison: Story = {};
export const Equipped: Story = {args: {item: wornSword}};
export const Busy: Story = {args: {busy: true}};
export const StackActions: Story = {args: {item: emeralds, worn: [], otherStacks: [otherEmeralds]}};
export const SingleNonEquipable: Story = {args: {item: new InventoryItem({...emeralds, id: 'emeralds-3', itemType: emeralds.type, quantity: 1, icon: 'topaz'})}};
