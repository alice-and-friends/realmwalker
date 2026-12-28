import type {Meta, StoryObj} from '@storybook/angular';
import {FullScreenModalComponent} from './full-screen-modal.component';
import {inModals, inside, phones, styles} from './story-modals';

const meta: Meta<FullScreenModalComponent> = {
  title: 'Components/Modals/Full-screen Modal',
  component: FullScreenModalComponent,
  tags: ['autodocs'],
  decorators: [inModals],
  parameters: {
    layout: 'fullscreen',
    docs: {description: {component: `
A modal that covers everything: \`<app-full-screen-modal heading="NPC" (closed)="returnToMap()">\`, from \`ModalsModule\`. Base, NPC, landmark, runestone, character, journal and battle log.

- Ways out: the X, or Back on Android. It can't be dragged.
- Put an \`<ion-content>\` inside, and an \`<ion-footer>\` if it needs one. A heading with more than text goes in an element with \`modalHeading\`.
- If the map should stay in sight, use [Sheet](?path=/docs/components-modals-sheet--docs).
    `}},
  },
};

export default meta;
type Story = StoryObj<FullScreenModalComponent>;

const modal = (heading: string, screen: Parameters<typeof inside>[0]) => `<app-full-screen-modal heading="${heading}">${inside(screen)}</app-full-screen-modal>`;

export const InTheGame: Story = {
  name: 'In the game',
  render: () => ({styles, template: phones([
    ['NPC', modal('NPC', 'buy')], ['Battle log', modal('Battle log', 'log')], ['Monster in the compendium', modal('Compendium', 'compendiumMonster')],
  ])}),
};

export const TryIt: Story = {
  name: 'Try it',
  parameters: {docs: {description: {story: 'A real one. Best at phone size, by itself and not on this page.'}}},
  render: () => ({
    props: {open: false},
    template: `
      <div style="padding: 16px"><app-button (click)="open = true">Open a full-screen modal</app-button></div>
      <ion-modal [isOpen]="open" (didDismiss)="open = false">
        <ng-template>
          <app-full-screen-modal heading="NPC" (closed)="open = false">
            <ion-content class="ion-padding"><p>Press the X.</p></ion-content>
          </app-full-screen-modal>
        </ng-template>
      </ion-modal>`,
  }),
};
