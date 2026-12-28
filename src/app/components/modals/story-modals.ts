import {IonicModule} from '@ionic/angular/lazy';
import {moduleMetadata} from '@storybook/angular';
import {StoryScreen, StoryScreensModule} from '../button/story-screens';
import {ButtonModule} from '../button/button.module';
import {ModalsModule} from './modals.module';

// Shared by the stories of Sheet and Full-screen Modal: the game's own screens, which have the two components in them

export const inModals = moduleMetadata({imports: [ModalsModule, IonicModule, StoryScreensModule, ButtonModule]});

export const inside = (screen: StoryScreen) => `<app-story-screen screen="${screen}" style="flex: 1; min-height: 0"></app-story-screen>`;

export const phones = (modals: [name: string, modal: string][]) => `
  <div class="phones" style="display: flex; flex-wrap: wrap; gap: 24px; padding: 24px; color: #fff">
    ${modals.map(([name, modal]) => `
      <section>
        <h2 style="margin: 0 0 12px; font-size: 18px">${name}</h2>
        <app-story-screen><div style="position: relative; display: flex; flex-direction: column; height: 667px">${modal}</div></app-story-screen>
      </section>`).join('')}
  </div>`;
