import {TestBed} from '@angular/core/testing';
import {buttonColors, DARK_MODE, lightMode} from '../../../theme/light-mode.testing';
import {UserService} from '../../services/user.service';
import {ButtonModule} from '../button/button.module';
import {NoAnswerComponent} from './no-answer.component';

describe('NoAnswerComponent', () => {
  it('has the buttons of dark mode in light mode too, as its page is always dark', () => {
    TestBed.configureTestingModule({
      imports: [ButtonModule], declarations: [NoAnswerComponent], providers: [{provide: UserService, useValue: {}}],
    });
    const end = lightMode();
    expect(buttonColors(TestBed.createComponent(NoAnswerComponent).nativeElement)).toEqual(DARK_MODE);
    end();
  });

  it('offers to try again first, shows that it does, and leaves a way out', () => {
    const userService = {loggingIn: false, retryLogin: jasmine.createSpy('retryLogin'), logoutAndRedirect: jasmine.createSpy('logoutAndRedirect')};
    TestBed.configureTestingModule({
      imports: [ButtonModule], declarations: [NoAnswerComponent], providers: [{provide: UserService, useValue: userService}],
    });
    const fixture = TestBed.createComponent(NoAnswerComponent);
    const looks = () => [...fixture.nativeElement.querySelectorAll('app-button ion-button')]
      .map((button: any) => [button.textContent.trim(), button.fill, !!button.disabled]);
    fixture.detectChanges();
    expect(looks()).toEqual([['Try again', 'solid', false], ['Log out', 'outline', false]]);
    const [again, logOut]: HTMLElement[] = [...fixture.nativeElement.querySelectorAll('app-button')];
    again.click();
    expect(userService.retryLogin).toHaveBeenCalledTimes(1);
    logOut.click();
    expect(userService.logoutAndRedirect).toHaveBeenCalledTimes(1);

    userService.loggingIn = true;
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    expect(looks()).toEqual([['Trying again', 'solid', true], ['Log out', 'outline', false]]);
  });
});
