import {fakeAsync, flushMicrotasks} from "@angular/core/testing";
import {Subject} from "rxjs";
import {DeathService} from "./death.service";

describe('DeathService', () => {
  let updates: Subject<'received' | 'failed'>;
  let userService: any;
  let modals: any[];
  let created: Subject<void> | undefined; // Set to hold back create()
  let options: any;
  let calls: string[];
  let backButton: any;
  let service: DeathService;

  beforeEach(() => {
    updates = new Subject();
    userService = {userUpdates$: updates, activeUser: {dead: false}};
    modals = [];
    calls = [];
    created = undefined;
    backButton = {unsubscribe: jasmine.createSpy()};
    const modalController = {
      create: jasmine.createSpy().and.callFake(async (value: any) => {
        options = value;
        let close: () => void;
        const closed = new Promise<void>(resolve => close = resolve);
        const modal: any = {canDismiss: value.canDismiss, remove: jasmine.createSpy(), onDidDismiss: () => closed};
        modal.present = jasmine.createSpy().and.resolveTo();
        modal.dismiss = jasmine.createSpy().and.callFake(async () => {
          if (modal.canDismiss === true) close();
        });
        modals.push(modal);
        if (created) await new Promise<void>(resolve => created!.subscribe(resolve));
        return modal;
      }),
    };
    const modalService = {dismissAll: async () => calls.push('dismissAll')};
    const router = {navigate: async (path: string[]) => calls.push(path.join())};
    const platform = {backButton: {subscribeWithPriority: jasmine.createSpy().and.returnValue(backButton)}};
    service = new DeathService(userService, modalController as any, modalService as any, router as any, platform as any);
  });

  function receive(user: object) {
    userService.activeUser = user;
    updates.next('received');
    flushMicrotasks();
  }

  it('opens for a user who is already dead', fakeAsync(() => {
    userService.activeUser = {dead: true};
    service.watch();
    flushMicrotasks();
    expect(modals[0].present).toHaveBeenCalledTimes(1);
    expect(options.backdropDismiss).toBeFalse();
    expect(options.canDismiss).toBeFalse();
  }));

  it('opens when a refresh shows a death, once', fakeAsync(() => {
    const stop = service.watch();
    service.watch();
    flushMicrotasks();
    expect(modals.length).toBe(0);
    receive({dead: true});
    receive({dead: true});
    expect(modals.length).toBe(1);
    expect(modals[0].dismiss).not.toHaveBeenCalled();
    stop();
  }));

  it('closes once the user is alive, goes to the map, and can open again', fakeAsync(() => {
    service.watch();
    receive({dead: true});
    receive({dead: false});
    expect(modals[0].dismiss).toHaveBeenCalledTimes(1);
    expect(calls).toEqual(['dismissAll', '/home']);
    expect(backButton.unsubscribe).toHaveBeenCalledTimes(1);
    receive({dead: true});
    expect(modals.length).toBe(2);
  }));

  it('closes also after the page that opened it has gone', fakeAsync(() => {
    const stop = service.watch();
    receive({dead: true});
    stop();
    receive({dead: false});
    expect(modals[0].dismiss).toHaveBeenCalledTimes(1);
    receive({dead: true});
    expect(modals.length).toBe(1);
  }));

  it('is never shown if the user is alive again by the time it exists', fakeAsync(() => {
    created = new Subject();
    service.watch();
    receive({dead: true});
    receive({dead: false});
    created.next();
    flushMicrotasks();
    expect(modals[0].present).not.toHaveBeenCalled();
    expect(modals[0].remove).toHaveBeenCalledTimes(1);
    expect(calls).toEqual([]);
  }));

  it('does nothing with an API that knows no death', fakeAsync(() => {
    service.watch();
    receive({hp: {current: 0}});
    userService.activeUser = undefined;
    updates.next('failed');
    flushMicrotasks();
    expect(modals.length).toBe(0);
  }));
});
