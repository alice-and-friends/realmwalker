import {CommonModule} from '@angular/common';
import {IonicModule} from '@ionic/angular/lazy';
import type {Meta, StoryObj} from '@storybook/angular';
import {componentWrapperDecorator, moduleMetadata} from '@storybook/angular';
import {HpBarComponent} from './hp-bar.component';
import type {ActiveCondition, Hp} from '../../models/user';

const hp = (current: number, regenPerHour = 0): Hp => ({
  current,
  max: 100,
  regenPerHour,
  progress: 0,
  nextChangeInSeconds: null,
});

const poison: ActiveCondition = {
  key: 'poison',
  name: 'Poisoned',
  harmful: true,
  damageType: 'poison',
  stacks: 2,
  expiresInSeconds: null,
  blocksRegeneration: false,
};

const bleeding: ActiveCondition = {
  key: 'bleeding',
  name: 'Bleeding',
  harmful: true,
  damageType: 'bleeding',
  stacks: 1,
  expiresInSeconds: null,
  blocksRegeneration: true,
};

const meta: Meta<HpBarComponent> = {
  title: 'Components/HP Bar',
  component: HpBarComponent,
  tags: ['autodocs'],
  decorators: [
    moduleMetadata({imports: [CommonModule, IonicModule], declarations: [HpBarComponent]}),
    componentWrapperDecorator(story => `<div style="width: 360px; max-width: 100%; min-height: 100px; position: relative; padding-top: 16px">${story}</div>`),
  ],
  args: {
    hp: hp(68),
    anchoredAt: Date.now(), // Or it has regenerated since 1970
    conditions: [],
    conditionDisplay: 'inside',
  },
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: 'The shared HP display used in the map header and character details. Each story fixes a meaningful server state; use Controls to explore its inputs. The icons and colors of conditions are explained in [Damage Types and Conditions](?path=/docs/design-system-damage-types-and-conditions--docs).',
      },
    },
  },
};

export default meta;
type Story = StoryObj<HpBarComponent>;

export const Healthy: Story = {};

export const Low: Story = {args: {hp: hp(12)}};

export const Full: Story = {args: {hp: hp(100)}};

export const Regenerating: Story = {args: {hp: hp(68, 60)}};

export const ConditionsInside: Story = {args: {conditions: [poison, bleeding]}};

export const ConditionChips: Story = {
  args: {conditions: [poison, bleeding], conditionDisplay: 'below'},
};

export const PausedInBattle: Story = {
  args: {hp: hp(12), conditions: [poison, bleeding], paused: true},
};

export const Detailed: Story = {
  args: {hp: hp(68, 60), detailed: true},
};

export const NoServerHp: Story = {args: {hp: undefined}};
