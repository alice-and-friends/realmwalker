import type {Meta, StoryObj} from '@storybook/angular';
import {moduleMetadata} from '@storybook/angular';
import {UserService} from '../../services/user.service';
import {NoAnswerComponent} from './no-answer.component';

const loginState = (loggingIn: boolean) => moduleMetadata({
  providers: [{provide: UserService, useValue: {loggingIn, retryLogin: () => {}, logoutAndRedirect: () => {}}}],
});

const meta: Meta<NoAnswerComponent> = {
  title: 'Buttons/Recovery Actions',
  component: NoAnswerComponent,
  tags: ['autodocs'],
  decorators: [],
  parameters: {
    layout: 'fullscreen',
    docs: {description: {component: 'The full-screen server recovery state uses a wide native primary button and a quieter log-out action.'}},
  },
};

export default meta;
type Story = StoryObj<NoAnswerComponent>;

export const ReadyToRetry: Story = {decorators: [loginState(false)]};
export const Retrying: Story = {decorators: [loginState(true)]};
