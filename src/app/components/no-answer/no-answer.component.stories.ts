import type {Meta, StoryObj} from '@storybook/angular';
import {componentWrapperDecorator, moduleMetadata} from '@storybook/angular';
import {UserService} from '../../services/user.service';
import {NoAnswerComponent} from './no-answer.component';

const loginState = (loggingIn: boolean) => moduleMetadata({
  providers: [{provide: UserService, useValue: {loggingIn, retryLogin: () => {}, logoutAndRedirect: () => {}}}],
});

const meta: Meta<NoAnswerComponent> = {
  title: 'Components/No Answer',
  component: NoAnswerComponent,
  tags: ['autodocs'],
  decorators: [componentWrapperDecorator(story => `<div style="position: relative; height: 600px">${story}</div>`)],
  parameters: {
    layout: 'fullscreen',
    docs: {description: {component: 'The full-screen server recovery state uses a wide button of its own and a quieter log-out action. It does not use the shared Button yet.'}},
  },
};

export default meta;
type Story = StoryObj<NoAnswerComponent>;

export const ReadyToRetry: Story = {decorators: [loginState(false)]};
export const Retrying: Story = {decorators: [loginState(true)]};
