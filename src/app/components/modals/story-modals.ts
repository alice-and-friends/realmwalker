import {IonicModule} from '@ionic/angular/lazy';
import {moduleMetadata} from '@storybook/angular';
import {StoryScreen, StoryScreensModule} from '../button/story-screens';
import {ButtonModule} from '../button/button.module';
import {ModalsModule} from './modals.module';

// Shared by the stories of Sheet and Full-screen Modal: the new header around what the game's own screens have in them.
// Until the game uses the two components, the screens' own headers are hidden here.

export const inModals = moduleMetadata({imports: [ModalsModule, IonicModule, StoryScreensModule, ButtonModule]});

export const styles = ['.phones ::ng-deep app-story-screen[data-screen] > * > ion-header { display: none }'];

export const siteHeading = `
  <div modalHeading style="display: flex; align-items: center; gap: 12px; padding: 8px 10px 8px 20px">
    <ion-icon color="primary" src="/assets/icon/location/battle-site.svg" aria-hidden="true" style="font-size: 52px"></ion-icon>
    <h1 style="margin: 0; font-size: 22px">Battle site</h1>
  </div>`;

export const inside = (screen: StoryScreen) => `<app-story-screen screen="${screen}" style="flex: 1; min-height: 0"></app-story-screen>`;

export const phones = (modals: [name: string, modal: string][]) => `
  <div class="phones" style="display: flex; flex-wrap: wrap; gap: 24px; padding: 24px; color: #fff">
    ${modals.map(([name, modal]) => `
      <section>
        <h2 style="margin: 0 0 12px; font-size: 18px">${name}</h2>
        <app-story-screen><div style="position: relative; display: flex; flex-direction: column; height: 667px">${modal}</div></app-story-screen>
      </section>`).join('')}
  </div>`;
