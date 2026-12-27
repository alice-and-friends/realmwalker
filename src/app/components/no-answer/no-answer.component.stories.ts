import type {Meta, StoryObj} from '@storybook/angular';
import {componentWrapperDecorator, moduleMetadata} from '@storybook/angular';
import {UserService} from '../../services/user.service';
import {ButtonModule} from '../button/button.module';
import {NoAnswerComponent} from './no-answer.component';

const loginState = (loggingIn: boolean) => moduleMetadata({
  imports: [ButtonModule],
  providers: [{provide: UserService, useValue: {loggingIn, retryLogin: () => {}, logoutAndRedirect: () => {}}}],
});

const meta: Meta<NoAnswerComponent> = {
  title: 'Components/No Answer',
  component: NoAnswerComponent,
  tags: ['autodocs'],
  decorators: [componentWrapperDecorator(story => `<div style="position: relative; height: 600px">${story}</div>`)],
  parameters: {
    layout: 'fullscreen',
    docs: {description: {component: 'The full-screen server recovery state: Try again is the main button, and Log out the quieter way out.'}},
  },
};

export default meta;
type Story = StoryObj<NoAnswerComponent>;

export const ReadyToRetry: Story = {decorators: [loginState(false)]};
export const Retrying: Story = {decorators: [loginState(true)]};
