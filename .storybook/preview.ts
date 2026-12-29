import {importProvidersFrom, provideZoneChangeDetection} from '@angular/core';
import {IonicModule} from '@ionic/angular/lazy';
import {applicationConfig} from '@storybook/angular';
import type {Preview} from '@storybook/angular';
import {create} from 'storybook/theming';

const docsTheme = create({
  base: 'dark',
  appBg: '#121212',
  appContentBg: '#121212',
  barBg: '#1e1e1e',
});

const preview: Preview = {
  decorators: [
    // As in main.ts: without it, a story does not show what arrives later. Goes with experimentalZoneless in angular.json
    applicationConfig({providers: [provideZoneChangeDetection(), importProvidersFrom(IonicModule.forRoot())]}),
  ],
  parameters: {
    layout: 'centered',
    options: {storySort: {order: ['Design System', 'Screens and Navigation', ['Screen Map', 'Modals'], 'Components', 'Items']}},
    backgrounds: {
      options: {
        game: {name: 'Game', value: '#121212'},
        light: {name: 'Light', value: '#ffffff'},
      },
    },
    docs: {theme: docsTheme},
    a11y: {test: 'todo'}, // Hints only: never fails anything
  },
  initialGlobals: {backgrounds: {value: 'game'}},
};

export default preview;
