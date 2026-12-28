import {CUSTOM_ELEMENTS_SCHEMA} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {Router} from '@angular/router';
import {AuthService} from '@auth0/auth0-angular';
import {of} from 'rxjs';
import {ButtonModule} from '../../components/button/button.module';
import {buttonColors, DARK_MODE, lightMode} from '../../../theme/light-mode.testing';
import {ObfuscateEmailPipe} from '../../obfuscate-email.pipe';
import {AnalyticsService} from '../../services/analytics.service';
import {LocationService} from '../../services/location.service';
import {UserService} from '../../services/user.service';
import {MainMenuPage} from './main-menu-page.component';

describe('MainMenuPage', () => {
  let router: jasmine.SpyObj<Router>;

  function open({authenticated = true, connected = true, tracking = true} = {}): HTMLElement {
    router = jasmine.createSpyObj('Router', ['navigate']);
    TestBed.configureTestingModule({
      imports: [ButtonModule],
      declarations: [MainMenuPage, ObfuscateEmailPipe],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
      providers: [
        {provide: AnalyticsService, useValue: {}},
        {provide: AuthService, useValue: {
          isAuthenticated$: of(authenticated),
          user$: of(authenticated ? {email: 'player@example.com'} : undefined),
        }},
        {provide: LocationService, useValue: {permissionsOK: true, tracking}},
        {provide: Router, useValue: router},
        {provide: UserService, useValue: {loggedIn: connected}},
      ],
    });
    const fixture = TestBed.createComponent(MainMenuPage);
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  const buttons = (page: HTMLElement) =>
    Array.from(page.querySelectorAll('ion-button')).map(button => button.textContent!.trim());

  it('offers only to log in before login', () => {
    const page = open({authenticated: false, connected: false});
    expect(buttons(page)).toEqual(['Log in']);
    expect(page.textContent).toContain('Not logged in');
    expect(page.textContent).toContain('Not connected to game server');
  });

  it('leads a logged in player to the map', () => {
    const page = open();
    expect(buttons(page)).toEqual(['Play now', 'Log out']);
    page.querySelector('.play-button')!.dispatchEvent(new Event('click'));
    expect(router.navigate).toHaveBeenCalledOnceWith(['/home']);
  });

  it('has shared buttons that let the picture through, and Play now stands out', () => {
    const looks = (page: HTMLElement) => [...page.querySelectorAll('app-button.see-through ion-button')]
      .map((button: any) => [button.textContent.trim(), button.fill, button.color]);
    expect(looks(open())).toEqual([['Play now', 'solid', 'danger'], ['Log out', 'outline', undefined]]);
    TestBed.resetTestingModule();
    expect(looks(open({authenticated: false, connected: false}))).toEqual([['Log in', 'solid', 'dark']]);
  });

  it('has the buttons of dark mode in light mode too, as the picture stays the same', () => {
    const end = lightMode();
    const page = open();
    document.body.append(page);
    expect(buttonColors(page.querySelector('app-button')!)).toEqual(DARK_MODE);
    page.remove();
    end();
  });

  it('does not let the player in without location tracking or the game server', () => {
    expect(buttons(open({tracking: false}))).toEqual(['Log out']);
    TestBed.resetTestingModule();
    expect(buttons(open({connected: false}))).toEqual(['Log out']);
  });
});
