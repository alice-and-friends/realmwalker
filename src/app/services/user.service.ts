import { Injectable } from '@angular/core';
import {Death, User, UserPreferences} from "../models/user";
import {ApiService} from "./api.service";
import {Router} from "@angular/router";
import {AnalyticsService} from "./analytics.service";
import {Capacitor} from "@capacitor/core";
import {environment as env} from "../../environments/environment";
import {AuthService} from "@auth0/auth0-angular";
import {finalize, firstValueFrom, Observable, Subject, tap, timeout} from "rxjs";
import {Browser} from "@capacitor/browser";
import {hpAnchor} from "./hp-prediction";

// Longer than the wait for a first GPS fix (RealmwalkerApiInterceptor)
const REFRESH_TIMEOUT_MS = 30_000;
const RESPAWN_TIMEOUT_MS = 15_000;

// From Auth0, when it can't give a token without the player logging in. Anything else (offline, a timeout) can pass.
const LOGIN_LOST = ['login_required', 'consent_required', 'interaction_required', 'mfa_required', 'missing_refresh_token', 'invalid_grant'];

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private initialized = false;
  private platform = Capacitor.getPlatform();
  public loggedIn = false;
  public loggingIn = false; // Waiting for the game server to say who the player is
  public loginFailed = false; // It didn't, and trying again may help. Then the app shows NoAnswerComponent.
  public activeUser: User | undefined;
  public activeUserReceivedAt = 0; // Date.now() when activeUser last arrived from the server

  public hpAnchoredAt = 0; // When activeUser.hp counts from (hpAnchor)

  // A user arrived from the server, or a refresh failed
  private userUpdates = new Subject<'received' | 'failed'>();
  public readonly userUpdates$ = this.userUpdates.asObservable();

  // The server refused a request because the player is dead
  private deaths = new Subject<void>();
  public readonly deaths$ = this.deaths.asObservable();
  // Changes when the player respawns or logs out. News of a death from before that is outdated.
  public life = 0;

  // GET /users/me requests are numbered, so a late response can't replace a newer one
  private lastRequest = 0;
  private lastAppliedRequest = 0;
  private lastLogin = 0; // The last of them that was for logging in
  private refreshing = false;
  private refreshAgain = false;
  private localChanges = 0; // Parts of activeUser updated from other responses

  constructor(private api: ApiService, private router: Router, private analytics: AnalyticsService, private auth: AuthService) {}

  async init(): Promise<void> {
    if (this.initialized) return; // Prevent multiple initializations

    console.log('⏳ Initializing user service...');

    await this.autoLogin();

    console.log('✅ User service initialized!');
    this.initialized = true;
  }

  setActiveUser(userObject: User) {
    this.activeUser = userObject
    this.analytics.setUserId(userObject.id)
  }

  nullifyActiveUser() {
    this.activeUser = undefined;
    this.lastAppliedRequest = this.lastRequest; // Answers still on their way belong to the old session
    this.refreshAgain = false;
    this.life++;
    this.loggedIn = false;
    this.loggingIn = false;
    this.loginFailed = false;
  }

  async autoLogin() {
    console.info('User service attempting auto-login')

    // Auth0
    if (await firstValueFrom(this.auth.isAuthenticated$)) {
      console.info('Auto-login: Auth0 OK')
    } else {
      console.info('Auto-login halted: Auth0 not authenticated')
      return false;
    }

    // Realmwalker server auth
    return this.getRealmWalkerUser();
  }

  logoutAndRedirect() {
    console.log('logoutAndRedirect called...')

    if (this.platform === 'web') {
      console.log('web logout')
      this.auth.logout({ logoutParams: { returnTo: document.location.origin } })
    }
    else {
      console.log('native logout')
      const returnTo = `${env.auth0.appId}://${env.auth0.domain}/capacitor/${env.auth0.appId}/callback`;

      this.auth
        .logout({
          logoutParams: {
            returnTo,
          },
          async openUrl(url: string) {
            await Browser.open({ url });
          }
        })
        .subscribe({
          next: () => {
            this.nullifyActiveUser()
            void this.router.navigate(['/'])
          }
        });
    }
  }

  async getRealmWalkerUser() {
    console.log('Authorizing user against game api...')
    const request = ++this.lastRequest;
    this.lastLogin = request;
    this.loggingIn = true;
    this.api.me({callerHandlesErrors: true}).pipe(timeout(REFRESH_TIMEOUT_MS)).subscribe({
      next: (response: any) => {
        if (request <= this.lastAppliedRequest) return false; // Logged out, or a newer one arrived first
        const previous = this.activeUser;
        this.setActiveUser(response);
        this.userReceived(request, previous);
        console.info('User authorized:', this.activeUser)
        this.loggedIn = true;
        this.loggingIn = false;
        this.loginFailed = false;
        return true;
      },
      error: (err: any) => {
        console.error('Error on login', err)
        if (request <= this.lastAppliedRequest) return false; // Must not log out a newer session
        if (request !== this.lastLogin) return false; // A newer attempt is still running
        if (isLoginRejected(err)) {
          this.logoutAndRedirect()
          return false;
        }
        this.loggingIn = false;
        this.loginFailed = !this.activeUser;
        return false;
      }
    });
  }

  retryLogin() {
    if (this.loginFailed && !this.loggingIn) void this.getRealmWalkerUser();
  }

  // Fetches the active user again. Only one refresh runs at a time. If one is already running, another follows it,
  // because the running one may have been answered before whatever the caller wants to see. joinInFlight: the
  // running one is good enough. A failure changes nothing and doesn't log out.
  refresh(options: { joinInFlight?: boolean } = {}) {
    if (!this.activeUser) return; // Logging in fetches the user
    if (this.refreshing) {
      if (!options.joinInFlight) this.refreshAgain = true;
      return;
    }

    this.refreshing = true;
    this.refreshAgain = false;
    const request = ++this.lastRequest;
    const localChanges = this.localChanges;
    this.api.me().pipe(
      timeout(REFRESH_TIMEOUT_MS),
      finalize(() => {
        this.refreshing = false;
        if (this.refreshAgain) this.refresh();
      }),
    ).subscribe({
      next: (response: any) => {
        if (request <= this.lastAppliedRequest) return; // Logged out, or a newer one arrived first
        if (localChanges !== this.localChanges) {
          this.refreshAgain = true; // It may lack what changed in the meantime
          return;
        }
        const previous = this.activeUser;
        this.activeUser = response;
        this.userReceived(request, previous);
      },
      error: (err: any) => {
        console.error('Refresh user failed', err)
        this.userUpdates.next('failed');
      }
    });
  }

  // Brings a dead player back. Safe to try again after an error.
  respawn(): Observable<User> {
    const id = this.activeUser?.id;
    return this.api.respawn().pipe(
      timeout(RESPAWN_TIMEOUT_MS),
      tap(user => {
        if (!this.activeUser || this.activeUser.id !== id) return; // Logged out in the meantime
        const previous = this.activeUser;
        this.activeUser = user;
        this.life++;
        this.userReceived(this.lastRequest, previous); // Refreshes still on their way may say dead
      }),
    );
  }

  // From a request that was refused. life: as it was when that request was made.
  playerDied(death: Death | null | undefined, life: number) {
    const previous = this.activeUser;
    if (!previous || life !== this.life) return;
    this.activeUser = {
      ...previous,
      dead: true,
      death: death ?? previous.death,
      hp: previous.hp && {...previous.hp, current: 0, regenPerHour: 0, progress: 0, nextChangeInSeconds: null},
    };
    this.userReceived(this.lastRequest, previous); // Refreshes still on their way may say alive
    this.deaths.next();
  }

  private userReceived(request: number, previous: User | undefined) {
    const now = Date.now();
    const hp = this.activeUser?.hp;
    const previousHp = previous?.id === this.activeUser?.id ? previous?.hp : undefined;
    this.hpAnchoredAt = hp ? hpAnchor(previousHp && {hp: previousHp, anchoredAt: this.hpAnchoredAt}, hp, now) : now;
    this.lastAppliedRequest = request;
    this.activeUserReceivedAt = now;
    this.userUpdates.next('received');
  }

  // For responses of other requests that include the new xp and level
  updateXpLevelReport(xpLevelReport: User['xpLevelReport']) {
    this.activeUser!.xpLevelReport = xpLevelReport;
    this.localChanges++;
  }

  updatePreference(key: string, value: string|number|boolean) {
    // @ts-ignore
    this.activeUser!.preferences[key] = value; // Optimistic update
    this.localChanges++;

    this.api.updatePreference(key, value).subscribe({
      next: (preferences: UserPreferences) => {
        this.activeUser!.preferences = preferences;
        this.localChanges++;
      },
      error: (err: any) => {
        console.error('Update user preference failed', err)
      }
    })
  }
}

// Only a new login can help
function isLoginRejected(error: any): boolean {
  return error?.status === 401 || LOGIN_LOST.includes(error?.error);
}
