import {NgZone} from "@angular/core";
import {discardPeriodicTasks, fakeAsync, flushMicrotasks, tick} from "@angular/core/testing";
import {Subject} from "rxjs";
import {HpRefreshService} from "./hp-refresh.service";

class TestHpRefreshService extends HpRefreshService {
  resume: () => void = () => {};
  removed = 0;

  protected override listenForResume(callback: () => void) {
    this.resume = callback;
    return Promise.resolve({remove: async () => { this.removed++; }});
  }
}

describe('HpRefreshService', () => {
  let userUpdates$: Subject<'received' | 'failed'>;
  let userService: any;
  let service: TestHpRefreshService;
  let hidden: boolean;

  beforeEach(() => {
    userUpdates$ = new Subject();
    userService = {userUpdates$, refresh: jasmine.createSpy('refresh'), activeUser: undefined, activeUserReceivedAt: 0};
    service = new TestHpRefreshService(userService, {run: (fn: () => void) => fn()} as NgZone);
    hidden = false;
    spyOnProperty(document, 'hidden').and.callFake(() => hidden);
  });

  function receive(nextChangeInSeconds: number | null) {
    userService.activeUser = {hp: {current: 50, max: 100, regenPerHour: 600, progress: 0, nextChangeInSeconds}};
    userService.activeUserReceivedAt = Date.now();
    userUpdates$.next('received');
  }

  function becomeVisible() {
    hidden = false;
    document.dispatchEvent(new Event('visibilitychange'));
  }

  it('refreshes when a condition is due, and again after each answer', fakeAsync(() => {
    receive(null);
    const stop = service.start();
    receive(4);
    tick(4_249);
    expect(userService.refresh).not.toHaveBeenCalled();
    tick(1);
    expect(userService.refresh).toHaveBeenCalledOnceWith({joinInFlight: true});

    receive(4);
    tick(4_250);
    expect(userService.refresh).toHaveBeenCalledTimes(2);
    stop();
  }));

  it('does not poll when nothing is due', fakeAsync(() => {
    receive(null);
    const stop = service.start();
    tick(3_600_000);
    expect(userService.refresh).not.toHaveBeenCalled();
    stop();
  }));

  it('backs off while refreshes fail', fakeAsync(() => {
    receive(0);
    const stop = service.start();
    userUpdates$.next('failed');
    tick(14_999);
    expect(userService.refresh).toHaveBeenCalledTimes(0);
    tick(1);
    expect(userService.refresh).toHaveBeenCalledTimes(1);
    userUpdates$.next('failed');
    tick(29_999);
    expect(userService.refresh).toHaveBeenCalledTimes(1);
    tick(1);
    expect(userService.refresh).toHaveBeenCalledTimes(2);
    stop();
  }));

  it('waits while hidden, then refreshes once for resume and visibilitychange together', fakeAsync(() => {
    receive(4);
    const stop = service.start();
    userService.refresh.and.callFake(() => receive(null)); // Answers right away
    hidden = true;
    tick(60_000);
    expect(userService.refresh).not.toHaveBeenCalled();

    becomeVisible();
    service.resume();
    expect(userService.refresh).toHaveBeenCalledTimes(1);
    stop();
  }));

  it('refreshes at the start if the user is old, e.g. after a battle', fakeAsync(() => {
    receive(null);
    tick(10_000);
    const stop = service.start();
    expect(userService.refresh).toHaveBeenCalledTimes(1);
    stop();
  }));

  it('cleans up timers and listeners', fakeAsync(() => {
    receive(4);
    const stop = service.start();
    flushMicrotasks();
    stop();
    expect(service.removed).toBe(1);

    tick(60_000);
    becomeVisible();
    service.resume();
    expect(userService.refresh).not.toHaveBeenCalled();
    discardPeriodicTasks();
  }));

  it('removes the resume listener even if stopped before it was added', fakeAsync(() => {
    receive(null);
    service.start()();
    flushMicrotasks();
    expect(service.removed).toBe(1);
  }));

  it('an old stop function does not stop a newer session', fakeAsync(() => {
    receive(null);
    const stopOld = service.start();
    const stopNew = service.start();
    stopOld();
    receive(4);
    tick(4_250);
    expect(userService.refresh).toHaveBeenCalledTimes(1);
    stopNew();
  }));
});
