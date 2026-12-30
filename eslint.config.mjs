// @ts-check
import angular from 'angular-eslint';
import {defineConfig, globalIgnores} from 'eslint/config';
import tseslint from 'typescript-eslint';


// Flags a plain <ion-button> in a template. Use <app-button> instead, so every button shares one look
const noPlainIonButton = {
  meta: {
    type: 'suggestion',
    messages: {plain: 'Use <app-button> instead of a plain <ion-button>, so the button looks the same everywhere.'},
    schema: [],
  },
  create(context) {
    return {
      Element(node) {
        if (node.name === 'ion-button') context.report({node, messageId: 'plain'});
      },
    };
  },
};

export default defineConfig([
  globalIgnores(['projects/**/*']),
  {
    files: ['**/*.ts'],
    extends: [angular.configs.tsRecommended],
    processor: angular.processInlineTemplates,
    rules: {
      '@angular-eslint/prefer-standalone': 'off',
      '@angular-eslint/prefer-inject': 'off',
      '@angular-eslint/component-class-suffix': ['error', {suffixes: ['Page', 'Component']}],
      '@angular-eslint/component-selector': ['error', {type: 'element', prefix: 'app', style: 'kebab-case'}],
      '@angular-eslint/directive-selector': ['error', {type: 'attribute', prefix: 'app', style: 'camelCase'}],
    },
  },
  {
    // Rules that need types. Only for src/, because tsconfig.json leaves out .storybook/
    files: ['src/**/*.ts'],
    plugins: {'@typescript-eslint': tseslint.plugin},
    languageOptions: {parserOptions: {projectService: true, tsconfigRootDir: import.meta.dirname}},
    rules: {
      // Wait for a promise, handle its error, or write void when neither matters
      '@typescript-eslint/no-floating-promises': 'error',
      // A new location or shop type must not be forgotten in a switch. One with a default is fine
      '@typescript-eslint/switch-exhaustiveness-check': ['error', {considerDefaultExhaustiveForUnions: true}],
    },
  },
  {
    files: ['**/*.html'],
    extends: [angular.configs.templateRecommended],
    plugins: {realmwalker: {rules: {'no-plain-ion-button': noPlainIonButton}}},
    rules: {
      '@angular-eslint/template/prefer-control-flow': 'error',
      // Use <app-button> from src/app/components/button, not a plain <ion-button>. Exceptions are listed below
      'realmwalker/no-plain-ion-button': 'error',
    },
  },
  {
    // Plain buttons that exist today. Each one needs a decision before it changes: see the list in the merge note
    files: [
      'src/app/pages/credits/credits.page.html',
      'src/app/pages/home/character-modal/character-modal.component.html',
      'src/app/pages/home/home.page.html',
      'src/app/pages/home/journal-modal/journal-modal.component.html',
      'src/app/pages/home/location-modal/base-modal/base-modal.component.html',
      'src/app/pages/home/location-modal/ley-line-modal/ley-line-modal.component.html',
      'src/app/pages/home/location-modal/npc-modal/npc-modal.component.html',
      'src/app/pages/home/location-modal/renewable-modal/renewable-modal.component.html',
      'src/app/pages/home/location-modal/runestone-modal/runestone-modal.component.html',
      'src/app/pages/settings/settings.page.html',
      'src/app/components/modals/modal.html',
      // The sound directive targets <ion-button>, so its test puts one in a test template
      'src/app/directives/sound.directive.spec.ts',
      'src/app/directives/sound.directive.spec.ts/*.html',
      // The component itself is the one place that may use <ion-button>
      'src/app/components/button/button.component.html',
    ],
    rules: {
      'realmwalker/no-plain-ion-button': 'off',
    },
  },
]);
