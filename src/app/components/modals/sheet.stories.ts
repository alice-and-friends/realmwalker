import type {Meta, StoryObj} from '@storybook/angular';
import {SHEET_OPTIONS, SheetComponent} from './sheet.component';
import {inModals, inside, phones} from './story-modals';

const meta: Meta<SheetComponent> = {
  title: 'Screens and Navigation/Modals/Sheet',
  component: SheetComponent,
  tags: ['autodocs'],
  decorators: [inModals],
  parameters: {
    layout: 'fullscreen',
    docs: {description: {component: `
A modal that slides up over part of the map: \`<app-sheet heading="Encounter" (closed)="returnToMap()">\`, from \`ModalsModule\`. Monster and battle site. The ley line is a sheet too, with the same X in a header of its own so far.

- It opens over 60% of the screen and can be dragged to 85%. Open it with \`openSheet()\` of \`ModalService\`, so that every sheet does the same.
- Ways out: the X, swipe down, tap the map, or Back on Android.
- Put an \`<ion-content>\` inside, and an \`<ion-footer>\` if it needs one. A heading with more than text goes in an element with \`modalHeading\`.
- If it should cover everything, use [Full-screen Modal](?path=/docs/screens-and-navigation-modals-full-screen-modal--docs).
    `}},
  },
};

export default meta;
type Story = StoryObj<SheetComponent>;

// Where Ionic puts it on the map, with its handle
const onTheMap = (sheet: string) => `
  <img src="/screens/map.webp" alt="" style="display: block; width: 375px; height: 667px; filter: brightness(.68)">
  <div style="position: absolute; inset: 40% 0 0; display: flex; flex-direction: column">
    <div style="position: absolute; z-index: 20; top: 6px; left: calc(50% - 18px); width: 36px; height: 5px; border-radius: 3px; background: #67686d"></div>
    ${sheet}
  </div>`;

export const OnTheMap: Story = {
  name: 'On the map',
  render: () => ({template: phones([
    ['Monster', onTheMap(inside('monsterSpawn'))],
    ['Battle site', onTheMap(inside('site'))],
  ])}),
};

export const TryIt: Story = {
  name: 'Try it',
  parameters: {docs: {description: {story: 'A real one, with Ionic\'s own dragging. Best at phone size, by itself and not on this page.'}}},
  render: () => ({
    props: {options: SHEET_OPTIONS, open: false},
    template: `
      <div style="padding: 16px"><app-button (click)="open = true">Open a sheet</app-button></div>
      <ion-modal [isOpen]="open" [breakpoints]="options.breakpoints" [initialBreakpoint]="options.initialBreakpoint" [handleBehavior]="options.handleBehavior"
                 (didDismiss)="open = false">
        <ng-template>
          <app-sheet heading="Encounter" (closed)="open = false">
            <ion-content class="ion-padding"><p>Swipe down, tap above, or press the X.</p></ion-content>
          </app-sheet>
        </ng-template>
      </ion-modal>`,
  }),
};
