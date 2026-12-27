import type {Meta, StoryObj} from '@storybook/angular';
import {moduleMetadata} from '@storybook/angular';
import {IonicModule} from '@ionic/angular/lazy';

// These are the Ionic button combinations currently used across RealmWalker.
// The gallery records existing choices; it does not define a new button component.
const meta: Meta = {
  title: 'Buttons/Ionic Buttons',
  tags: ['autodocs'],
  decorators: [moduleMetadata({imports: [IonicModule]})],
  parameters: {
    layout: 'centered',
    docs: {description: {component: 'A reference for current Ionic button fills, colors, sizes, and disabled states. These examples use the app theme.'}},
  },
};

export default meta;
type Story = StoryObj;

export const Actions: Story = {
  render: () => ({template: `
    <div style="width: 320px; max-width: 100%; padding: 16px; background: #1e1e1e">
      <ion-button expand="block" color="light">Equip</ion-button>
      <ion-button expand="block" fill="outline" color="medium">Cancel</ion-button>
      <ion-button expand="block" color="dark">Journey onwards</ion-button>
    </div>
  `}),
};

export const IntentColors: Story = {
  render: () => ({template: `
    <div style="width: 320px; max-width: 100%; padding: 16px; background: #1e1e1e">
      <ion-button expand="block" color="success">Take all</ion-button>
      <ion-button expand="block" color="danger">Battle</ion-button>
      <ion-button expand="block" color="dark" fill="outline">Change equipment</ion-button>
    </div>
  `}),
};

export const CompactAndClear: Story = {
  render: () => ({template: `
    <div style="display: flex; align-items: center; gap: 8px; padding: 16px; background: #1e1e1e">
      <ion-button size="small" fill="clear" color="light" aria-label="Inventory">Inventory</ion-button>
      <ion-button size="small" fill="outline" color="medium" aria-label="One less">−</ion-button>
      <ion-button size="small" fill="outline" color="medium" aria-label="One more">+</ion-button>
    </div>
  `}),
};

export const Disabled: Story = {
  render: () => ({template: `
    <div style="width: 320px; max-width: 100%; padding: 16px; background: #1e1e1e">
      <ion-button expand="block" color="light" disabled>Equip</ion-button>
      <ion-button expand="block" fill="outline" color="medium" disabled>Change equipment</ion-button>
      <ion-button expand="block" color="danger" disabled>Battle</ion-button>
    </div>
  `}),
};
