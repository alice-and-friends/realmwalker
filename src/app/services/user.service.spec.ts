import {fakeAsync, tick} from "@angular/core/testing";
import {NavigationCancel, NavigationCancellationCode, NavigationEnd} from "@angular/router";
import {of, Subject, throwError} from "rxjs";
import {ActiveBattle, Death, User} from "../models/user";
import {UserService} from "./user.service";

function user(current: number, id = 'jane'): User {
  return {
    id,
    hp: {current, max: 100, regenPerHour: 600, progress: 0, nextChangeInSeconds: null},
    xpLevelReport: {xp: 1},
    preferences: {sound: true},
  } as User;
}

describe('UserService refresh', () => {
  let requests: Subject<User>[];
  let updates: string[];
  let logout: jasmine.Spy;
  let respawns: Subject<User>[];
  let service: UserService;
  let router: { url: string, navigated: boolean, navigate: jasmine.Spy, events: Subject<any>, getCurrentNavigation: () => any };
  let navigating: boolean;

  beforeEach(() => {
    requests = [];
    updates = [];
    respawns = [];
    logout = jasmine.createSpy('logout').and.returnValue(of(undefined));
    const api = {
      me: () => {
        const request = new Subject<User>();
        requests.push(request);
        return request;
      },
      updatePreference: () => new Subject(),
      respawn: () => {
        respawns.push(new Subject());
        return respawns[respawns.length - 1];
      },
    };
    const analytics = {setUserId: () => {}};
    navigating = false;
    router = {url: '/home', navigated: true, navigate: jasmine.createSpy('navigate'), events: new Subject(), getCurrentNavigation: () => navigating ? {} : null};
    const auth = {logout, isAuthenticated$: of(true)};
    service = new UserService(api as any, router as any, analytics as any, auth as any);
    service.userUpdates$.subscribe(update => updates.push(update));
    spyOn(console, 'error');
    spyOn(console, 'info');
    spyOn(console, 'log');
  });

  function respond(index: number, response: User) {
    requests[index].next(response);
    requests[index].complete();
  }

  function login() {
    void service.getRealmWalkerUser();
    respond(0, user(50));
    updates = [];
  }

  it('replaces the user and says so', () => {
    login();
    service.refresh();
    respond(1, user(60));

    expect(service.activeUser?.hp?.current).toBe(60);
    expect(updates).toEqual(['received']);
  });

  it('reports the user that logging in fetched', () => {
    void service.getRealmWalkerUser();
    respond(0, user(50));

    expect(updates).toEqual(['received']);
    expect(service.loggedIn).toBeTrue();
  });

  it('does nothing before logging in', () => {
    service.refresh();
    expect(requests.length).toBe(0);
  });

  it('never overlaps: callers that can, join the running request', () => {
    login();
    service.refresh();
    service.refresh({joinInFlight: true});
    respond(1, user(60));

    expect(requests.length).toBe(2);
  });

  it('runs once more for callers that need an answer from after now', () => {
    login();
    service.refresh();
    service.refresh();
    service.refresh();
    expect(requests.length).toBe(2);

    respond(1, user(60));
    expect(requests.length).toBe(3);
    respond(2, user(70));
    expect(requests.length).toBe(3);
    expect(service.activeUser?.hp?.current).toBe(70);
  });

  it('ignores a late response that is older than one already shown', () => {
    login();
    service.refresh();
    void service.getRealmWalkerUser();
    respond(2, user(80));
    respond(1, user(60));

    expect(service.activeUser?.hp?.current).toBe(80);
  });

  it('keeps the user and stays logged in when it fails', () => {
    login();
    service.refresh();
    requests[1].error('Server error');

    expect(service.activeUser?.hp?.current).toBe(50);
    expect(service.loggedIn).toBeTrue();
    expect(logout).not.toHaveBeenCalled();
    expect(updates).toEqual(['failed']);

    service.refresh();
    expect(requests.length).toBe(3);
  });

  describe('when logging in fails', () => {
    function failLogin(error: any) {
      void service.getRealmWalkerUser();
      requests[requests.length - 1].error(error);
    }

    [{status: 0}, {status: 500}, {status: 503}, {status: 429}, {error: 'timeout'}, new TypeError('Failed to fetch')].forEach(error => {
      it(`keeps the login and can try again after ${error instanceof Error ? error.message : JSON.stringify(error)}`, () => {
        failLogin(error);
        expect(logout).not.toHaveBeenCalled();
        expect(service.loginFailed).toBeTrue();
        expect(service.loggingIn).toBeFalse();

        service.retryLogin();
        service.retryLogin();
        expect(requests.length).toBe(2);
        expect(service.loggingIn).toBeTrue();
        expect(service.loginFailed).toBeTrue(); // Until there is an answer

        respond(1, user(50));
        expect(service.loggedIn).toBeTrue();
        expect(service.loginFailed).toBeFalse();
        expect(service.loggingIn).toBeFalse();
      });
    });

    [{status: 401}, {error: 'login_required'}, {error: 'invalid_grant'}, {error: 'missing_refresh_token'}].forEach(error => {
      it(`logs out after ${JSON.stringify(error)}`, () => {
        failLogin(error);
        expect(logout).toHaveBeenCalledTimes(1);
        expect(service.loginFailed).toBeFalse();
      });
    });

    it('gives up on a server that never answers', fakeAsync(() => {
      void service.getRealmWalkerUser();
      tick(30_000);
      expect(service.loginFailed).toBeTrue();
      expect(logout).not.toHaveBeenCalled();
    }));

    it('waits for a newer attempt', () => {
      void service.getRealmWalkerUser();
      void service.getRealmWalkerUser();
      requests[0].error({status: 401});
      expect(logout).not.toHaveBeenCalled();
      expect(service.loginFailed).toBeFalse();
      expect(service.loggingIn).toBeTrue();
    });

    it('keeps the pages of a player who is known already', () => {
      login();
      failLogin({status: 500});
      expect(service.loginFailed).toBeFalse();
      expect(service.loggedIn).toBeTrue();
    });

    it('is over after logging out', () => {
      failLogin({status: 500});
      service.nullifyActiveUser();
      expect(service.loginFailed).toBeFalse();
    });
  });

  describe('a login that is refused in the middle of a session', () => {
    it('ends it, once', () => {
      login();
      service.loginRejected(service.life);
      service.loginRejected(service.life);
      expect(logout).toHaveBeenCalledTimes(1);
    });

    it('tries again at the next one when logging out fails', () => {
      login();
      logout.and.returnValue(throwError(() => new Error('No browser')));
      service.loginRejected(service.life);
      service.loginRejected(service.life);
      expect(logout).toHaveBeenCalledTimes(2);
    });

    it('leaves it to the login when one is on its way again', () => {
      login();
      void service.getRealmWalkerUser();
      service.loginRejected(service.life);
      expect(logout).not.toHaveBeenCalled();
      requests[1].error({status: 401});
      expect(logout).toHaveBeenCalledTimes(1);
    });

    it('leaves a new session and a login on its way alone', () => {
      login();
      const life = service.life;
      service.nullifyActiveUser();
      void service.getRealmWalkerUser();
      service.loginRejected(service.life);
      respond(1, user(50));
      service.loginRejected(life);
      expect(logout).not.toHaveBeenCalled();
      service.loginRejected(service.life);
      expect(logout).toHaveBeenCalledTimes(1);
    });
  });

  describe('the battle', () => {
    const dragon: ActiveBattle = {id: 6, opponentType: 'dungeon', opponentId: 'd', opponentName: 'Ancient Dragon'};
    const fighting = (battle: ActiveBattle | null | undefined = dragon) => ({...user(50), battle});

    function start(url: string, battle: ActiveBattle | null = dragon) {
      router.url = url;
      void service.getRealmWalkerUser();
      respond(0, fighting(battle));
    }

    ['/', '/main-menu', '/home', '/home?x=1'].forEach(url => {
      it(`opens at a start on ${url}`, () => {
        start(url);
        expect(router.navigate).toHaveBeenCalledOnceWith(['/battle', 6], {replaceUrl: true});
      });
    });

    ['/battle/6', '/battle/5', '/settings', '/compendium/items', '/homes'].forEach(url => {
      it(`does not interrupt a start on ${url}`, () => {
        start(url);
        expect(service.battle).toEqual(dragon);
        expect(router.navigate).not.toHaveBeenCalled();
      });
    });

    it('does not open without one, or for a player who is known already', () => {
      start('/home', null);
      service.refresh();
      respond(1, fighting());
      expect(service.battle).toEqual(dragon);
      void service.getRealmWalkerUser();
      respond(2, fighting());
      expect(router.navigate).not.toHaveBeenCalled();
    });

    it('waits for the page that is on its way', () => {
      navigating = true;
      start('/');
      router.events.next(new NavigationCancel(1, '/', '', NavigationCancellationCode.Redirect));
      expect(router.navigate).not.toHaveBeenCalled();
      router.url = '/settings';
      router.events.next(new NavigationEnd(2, '/settings', '/settings'));
      router.url = '/home';
      router.events.next(new NavigationEnd(3, '/home', '/home'));
      expect(router.navigate).not.toHaveBeenCalled();
    });

    it('is over at once when the battle page says so, whatever older answers say', () => {
      start('/battle/6');
      service.refresh();
      service.battleEnded(6);
      respond(1, fighting());
      expect(service.battle).toBeNull();
      respond(2, fighting(null));
      expect(service.battle).toBeNull();
    });

    it('stays when another one has ended', () => {
      start('/battle/5');
      service.battleEnded(5);
      expect(service.battle).toEqual(dragon);
    });

    it('believes the battle page over a login that was asked before', () => {
      router.url = '/battle/6';
      void service.getRealmWalkerUser();
      service.battleEnded(6);
      respond(0, fighting());
      expect(service.battle).toBeNull();
      expect(requests.length).toBe(2);
      respond(1, fighting(null));
      expect(requests.length).toBe(2);
    });

    it('is left alone when it can not be found, but not a next one', () => {
      start('/battle/6');
      service.battleEnded(6, true);
      service.refresh();
      respond(1, fighting());
      expect(service.battle).toBeNull();
      service.refresh();
      respond(2, fighting({...dragon, id: 7}));
      expect(service.battle?.id).toBe(7);
    });

    it('is known from the battle page alone when the API is older', () => {
      login();
      service.battleStarted(dragon);
      service.refresh();
      respond(1, user(60));
      expect(service.battle).toEqual(dragon);
    });

    it('is over when the player has died or logged out', () => {
      start('/battle/6');
      service.playerDied(null, service.life);
      expect(service.battle).toBeNull();
      service.battleStarted(dragon);
      service.nullifyActiveUser();
      expect(service.battle).toBeNull();
    });
  });

  it('gives up on a request that never answers', fakeAsync(() => {
    login();
    service.refresh();
    tick(30_000);

    expect(updates).toEqual(['failed']);
    service.refresh();
    expect(requests.length).toBe(3);
    respond(2, user(60));
  }));

  it('does not bring back a user who logged out meanwhile', () => {
    login();
    service.refresh();
    service.nullifyActiveUser();
    respond(1, user(60));

    expect(service.activeUser).toBeUndefined();
  });

  it('does not log in again when the login is answered after logging out', () => {
    void service.getRealmWalkerUser();
    service.nullifyActiveUser();
    respond(0, user(50));

    expect(service.activeUser).toBeUndefined();
    expect(service.loggedIn).toBeFalse();
  });

  it('logs out when logging in fails, but not for a login that is already outdated', () => {
    void service.getRealmWalkerUser();
    service.nullifyActiveUser();
    void service.getRealmWalkerUser();
    requests[0].error({status: 401});
    expect(logout).not.toHaveBeenCalled();

    requests[1].error({status: 401});
    expect(logout).toHaveBeenCalledTimes(1);
  });

  it('asks again instead of undoing a preference changed meanwhile', () => {
    login();
    service.refresh();
    service.updatePreference('sound', false);
    respond(1, user(60));

    expect(service.activeUser?.preferences.sound).toBeFalse();
    expect(requests.length).toBe(3);
  });

  it('asks again instead of undoing xp gained meanwhile', () => {
    login();
    service.refresh();
    service.updateXpLevelReport({xp: 2} as User['xpLevelReport']);
    respond(1, user(60));

    expect(service.activeUser?.xpLevelReport.xp).toBe(2);
    expect(requests.length).toBe(3);
  });

  it('respawns, and ignores refreshes from before that', () => {
    login();
    service.refresh();
    service.respawn().subscribe();
    service.refresh();
    respawns[0].next({...user(100), dead: false});
    expect(service.activeUser?.hp?.current).toBe(100);
    expect(updates).toEqual(['received']);

    respond(1, {...user(0), dead: true});
    expect(service.activeUser?.dead).toBeFalse();
    respond(2, {...user(100), dead: false}); // Asked after the respawn
    expect(service.activeUser?.dead).toBeFalse();
  });

  describe('told by a refused request that the player is dead', () => {
    const death = {xpLost: 5} as Death;
    let deaths: number;

    beforeEach(() => {
      deaths = 0;
      service.deaths$.subscribe(() => deaths++);
    });

    it('believes it over refreshes from before that', () => {
      login();
      service.refresh();
      service.playerDied(death, service.life);
      expect(service.activeUser?.dead).toBeTrue();
      expect(service.activeUser?.death).toBe(death);
      expect(service.activeUser?.hp).toEqual({current: 0, max: 100, regenPerHour: 0, progress: 0, nextChangeInSeconds: null});
      expect(updates).toEqual(['received']);
      expect(deaths).toBe(1);

      respond(1, user(1));
      expect(service.activeUser?.dead).toBeTrue();
    });

    it('keeps the summary it has if none comes along', () => {
      login();
      service.activeUser!.death = death;
      service.playerDied(undefined, service.life);
      expect(service.activeUser?.death).toBe(death);
    });

    it('ignores it when the player has respawned or logged out since that request', () => {
      login();
      const life = service.life;
      service.respawn().subscribe();
      respawns[0].next({...user(100), dead: false});
      service.playerDied(death, life);
      expect(service.activeUser?.dead).toBeFalse();

      const nextLife = service.life;
      service.nullifyActiveUser();
      service.playerDied(death, nextLife);
      expect(service.activeUser).toBeUndefined();
      expect(deaths).toBe(0);
    });
  });

  it('passes on that respawning failed, also without an answer', fakeAsync(() => {
    login();
    const errors: any[] = [];
    service.respawn().subscribe({error: error => errors.push(error)});
    respawns[0].error('No');
    service.respawn().subscribe({error: error => errors.push(error)});
    tick(15_000);
    expect(errors.length).toBe(2);
    expect(service.activeUser?.hp?.current).toBe(50);
  }));

  it('does not bring back a user who logged out while respawning', () => {
    login();
    service.respawn().subscribe();
    service.nullifyActiveUser();
    respawns[0].next(user(100));
    expect(service.activeUser).toBeUndefined();
  });

  it('anchors hp to when the response arrived, not to another user', () => {
    const now = spyOn(Date, 'now').and.returnValue(1_000_000);
    login();
    expect(service.hpAnchoredAt).toBe(1_000_000);

    now.and.returnValue(1_006_100); // Shows 51 by now. The same answer again is 1 HP behind: real damage
    service.refresh();
    respond(1, user(50));
    expect(service.hpAnchoredAt).toBe(1_006_100);

    now.and.returnValue(1_007_100); // 1 s later the server is 1 s behind: only latency
    service.refresh();
    respond(2, user(50));
    expect(service.hpAnchoredAt).toBeCloseTo(1_006_100, 3);

    void service.getRealmWalkerUser();
    respond(3, user(50, 'john'));
    expect(service.hpAnchoredAt).toBe(1_007_100);
  });
});
