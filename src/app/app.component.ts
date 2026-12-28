import {Component, HostListener, NgZone, OnDestroy, OnInit} from '@angular/core';
import {Location} from '@angular/common';
import {AuthService} from "@auth0/auth0-angular";
import {UserService} from "./services/user.service";
import {LocationService} from "./services/location.service";
import {ApiService} from "./services/api.service";
import {App} from "@capacitor/app";
import {filter, mergeMap, Subscription} from "rxjs";
import {Browser} from "@capacitor/browser";
import {environment as env} from "../environments/environment";
import {NavigationEnd, Router} from "@angular/router";
import {AnalyticsService} from "./services/analytics.service";
import {DeathService} from "./services/death.service";

@Component({
    selector: 'app-root',
    templateUrl: 'app.component.html',
    styleUrls: ['app.component.scss'],
    standalone: false
})
export class AppComponent implements OnInit, OnDestroy {
  serverTime?: Date;
  clientTime?: Date;
  private serverTimeSub?: Subscription;
  private clientTimeSub?: Subscription;
  private stopDeathWatch?: () => void;
  callbackUri = `${env.auth0.appId}://${env.auth0.domain}/capacitor/${env.auth0.appId}/callback`;

  constructor(
    public analytics: AnalyticsService,
    public api: ApiService,
    public auth: AuthService,
    public location: LocationService,
    public userService: UserService,
    private ngZone: NgZone,
    private router: Router,
    private deathService: DeathService,
    private browserLocation: Location,
  ) {}

  async ngOnInit() {
    this.stopDeathWatch = this.deathService.watch();

    // Time keeping
    this.serverTimeSub = this.api.serverTime$.subscribe(time => {
      this.serverTime = time;
    });
    this.clientTimeSub = this.api.clientTime$.subscribe(time => {
      this.clientTime = time;
    });

    // Analytics
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe((event: any) => {
      this.analytics.trackPageView(event.urlAfterRedirects);
    });

    // Use Capacitor's App plugin to subscribe to the `appUrlOpen` event
    // ...This should trigger whenever we return from one of Auth0's hosted screens
    void App.addListener('appUrlOpen', ({ url }) => {
      console.log('EVENT appUrlOpen');
      // Must run inside an NgZone for Angular to pick up the changes
      // https://capacitorjs.com/docs/guides/angular
      this.ngZone.run(() => {
        if (url?.startsWith(this.callbackUri)) {
          // If the URL is an authentication callback URL...
          if (
            url.includes('state=') &&
            (url.includes('error=') || url.includes('code='))
          ) {
            // Call handleRedirectCallback and close the browser
            this.auth
              .handleRedirectCallback(url)
              .pipe(mergeMap(() => Browser.close()))
              .subscribe({
                next: (a: any) => {
                  void this.userService.autoLogin();
                }
              });
          } else {
            void Browser.close();
          }
        }
        else {
          console.log('Does not contain callbackUri')
        }
      });
    });
  }

  // Going back over a page load (a typed address, a login) can bring back a frozen copy of the app: the map from before a
  // battle, for example. Start afresh instead.
  @HostListener('window:pageshow', ['$event'])
  onPageShow({persisted}: PageTransitionEvent) {
    if (persisted) this.reload();
  }

  protected reload() {
    window.location.reload();
  }

  // A start on the address of a battle: it must not load before the server has said whether to ask about it first
  get checkingBattle(): boolean {
    return this.userService.loggingIn && !this.userService.activeUser && isBattle(this.browserLocation.path());
  }

  /** The developer info box would cover the controls at the bottom of the battle screen, so it's left out there. */
  get showDeveloperInfo(): boolean {
    return !!this.userService.activeUser?.preferences?.developer && !isBattle(this.router.url)
      && !this.userService.unfinishedBattle;
  }

  ngOnDestroy() {
    this.stopDeathWatch?.();
    if (this.serverTimeSub) {
      this.serverTimeSub.unsubscribe();
    }
    if (this.clientTimeSub) {
      this.clientTimeSub.unsubscribe();
    }
  }
}

function isBattle(url: string): boolean {
  return /^\/battle(?:[/?#]|$)/.test(url);
}
