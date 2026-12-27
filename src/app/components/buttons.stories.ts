import type {Meta, StoryObj} from '@storybook/angular';
import {moduleMetadata} from '@storybook/angular';
import {IonicModule} from '@ionic/angular/lazy';

// How the game used Ionic's buttons before the shared one (Design System/Button)
const meta: Meta = {
  title: 'Buttons/Ionic Buttons',
  tags: ['autodocs'],
  decorators: [moduleMetadata({imports: [IonicModule]})],
  parameters: {
    layout: 'centered',
    docs: {description: {component: 'Ionic buttons as they were before the shared Button. The game still uses the small ones like this. New screens use Design System/Button.'}},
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
