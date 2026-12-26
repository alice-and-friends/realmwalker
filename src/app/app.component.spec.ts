import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AuthService } from '@auth0/auth0-angular';
import { NEVER, of } from 'rxjs';
import { Location } from '@angular/common';

import { AppComponent } from './app.component';
import { AnalyticsService } from './services/analytics.service';
import { ApiService } from './services/api.service';
import { DeathService } from './services/death.service';
import { LocationService } from './services/location.service';
import { UserService } from './services/user.service';

describe('AppComponent', () => {
  let fixture: ComponentFixture<AppComponent>;
  let router: { url: string, events: typeof NEVER };
  let preferences: { developer: boolean };
  let stopDeathWatch: jasmine.Spy;
  let userService: { activeUser: any, loginFailed: boolean, loggingIn: boolean, unfinishedBattle: any };
  let address: string;

  beforeEach(async () => {
    router = { url: '/home', events: NEVER };
    preferences = { developer: true };
    stopDeathWatch = jasmine.createSpy();
    userService = { activeUser: { preferences }, loginFailed: false, loggingIn: false, unfinishedBattle: null };
    address = '/home';
    await TestBed.configureTestingModule({
      declarations: [AppComponent],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
      providers: [
        { provide: AnalyticsService, useValue: {} },
        { provide: ApiService, useValue: { serverTime$: NEVER, clientTime$: NEVER, timeDifference: 0 } },
        { provide: AuthService, useValue: { isLoading$: of(false) } },
        { provide: LocationService, useValue: { latitude: 1, longitude: 2 } },
        { provide: UserService, useValue: userService },
        { provide: Router, useValue: router },
        { provide: Location, useValue: { path: () => address } },
        { provide: DeathService, useValue: { watch: () => stopDeathWatch } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(AppComponent);
  });

  function developerInfo(url: string): boolean {
    router.url = url;
    fixture.detectChanges();
    return fixture.nativeElement.textContent.includes('TimeDiff');
  }

  it('should create the app', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('watches for the death of the player on every page', () => {
    const watch = spyOn(TestBed.inject(DeathService), 'watch').and.callThrough();
    fixture.detectChanges();
    expect(watch).toHaveBeenCalledTimes(1);
    expect(stopDeathWatch).not.toHaveBeenCalled();
    fixture.destroy();
    expect(stopDeathWatch).toHaveBeenCalledTimes(1);
  });

  it('shows developers the info box, except in battles', () => {
    expect(developerInfo('/home')).toBeTrue();
    expect(developerInfo('/battle/12')).toBeFalse();
    expect(developerInfo('/battle/12?from=map')).toBeFalse();
    expect(developerInfo('/home')).toBeTrue();
    expect(developerInfo('/battles')).toBeTrue();
  });

  it('does not show the info box to other players', () => {
    preferences.developer = false;
    expect(developerInfo('/home')).toBeFalse();
  });

  it('starts afresh when the browser brings back a frozen copy, not at a normal start', () => {
    const reload = spyOn(fixture.componentInstance as any, 'reload');
    fixture.detectChanges();
    window.dispatchEvent(new PageTransitionEvent('pageshow', {persisted: false}));
    expect(reload).not.toHaveBeenCalled();
    window.dispatchEvent(new PageTransitionEvent('pageshow', {persisted: true}));
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('shows that the server did not answer in place of the pages', () => {
    const shown = (name: string) => !!fixture.nativeElement.querySelector(name);
    userService.loginFailed = true;
    fixture.detectChanges();
    expect(shown('app-no-answer')).toBeTrue();
    expect(shown('ion-router-outlet')).toBeFalse();

    userService.loginFailed = false;
    fixture.detectChanges();
    expect(shown('app-no-answer')).toBeFalse();
    expect(shown('ion-router-outlet')).toBeTrue();
  });

  it('asks about an unfinished battle in place of the pages', () => {
    const shown = (name: string) => !!fixture.nativeElement.querySelector(name);
    userService.unfinishedBattle = {id: 7};
    fixture.detectChanges();
    expect(shown('app-unfinished-battle')).toBeTrue();
    expect(shown('ion-router-outlet')).toBeFalse();
    expect(developerInfo('/home')).toBeFalse();

    userService.unfinishedBattle = null;
    fixture.detectChanges();
    expect(shown('app-unfinished-battle')).toBeFalse();
    expect(shown('ion-router-outlet')).toBeTrue();
  });

  it('does not load a battle before the server has said who the player is', () => {
    const pages = () => {
      fixture.detectChanges();
      return !!fixture.nativeElement.querySelector('ion-router-outlet');
    };
    const user = userService.activeUser;
    userService.activeUser = undefined;
    userService.loggingIn = true;
    expect(pages()).toBeTrue(); // On the map
    address = '/battle/7';
    expect(pages()).toBeFalse();
    userService.activeUser = user;
    expect(pages()).toBeTrue();
    userService.activeUser = undefined;
    userService.loggingIn = false; // Not logged in: the guard of the page sees to it
    expect(pages()).toBeTrue();
  });
});
