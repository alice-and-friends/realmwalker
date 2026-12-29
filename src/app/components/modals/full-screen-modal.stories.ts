import type {Meta, StoryObj} from '@storybook/angular';
import {FullScreenModalComponent} from './full-screen-modal.component';
import {inModals, inside, phones} from './story-modals';

const meta: Meta<FullScreenModalComponent> = {
  title: 'Screens and Navigation/Modals/Full-screen Modal',
  component: FullScreenModalComponent,
  tags: ['autodocs'],
  decorators: [inModals],
  parameters: {
    layout: 'fullscreen',
    docs: {description: {component: `
A modal that covers everything: \`<app-full-screen-modal heading="NPC" (closed)="returnToMap()">\`, from \`ModalsModule\`. Base, NPC, landmark, runestone, character, journal and battle log. Only the battle log and the compendium's monster use the component so far: the others have the same X in a header of their own.

- Open it with \`openFullScreen()\` of \`ModalService\`.
- Ways out: the X, or Back on Android. It can't be dragged. On a wide screen most of them are a box in the middle, and a tap beside it closes them too.
- Put an \`<ion-content>\` inside, and an \`<ion-footer>\` if it needs one. A heading with more than text goes in an element with \`modalHeading\`.
- If the map should stay in sight, use [Sheet](?path=/docs/screens-and-navigation-modals-sheet--docs).
    `}},
  },
};

export default meta;
type Story = StoryObj<FullScreenModalComponent>;

export const InTheGame: Story = {
  name: 'In the game',
  render: () => ({template: phones([
    ['Battle log', inside('log')], ['Monster in the compendium', inside('compendiumMonster')],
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
