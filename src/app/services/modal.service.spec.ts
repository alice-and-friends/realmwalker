import {ModalController, ModalOptions} from '@ionic/angular/lazy';
import {SHEET_OPTIONS} from '../components/modals/sheet.component';
import {ModalService} from './modal.service';

class ScreenComponent {}

describe('ModalService', () => {
  let service: ModalService;
  let created: ModalOptions[];
  let closed: string[];

  // Closes as Ionic does: says so once, however it was closed
  function fakeModal(options: ModalOptions) {
    let tell!: () => void;
    const done = new Promise<void>(resolve => tell = resolve);
    return {
      present: jasmine.createSpy('present').and.resolveTo(),
      onDidDismiss: () => done,
      dismiss: jasmine.createSpy('dismiss').and.callFake(async () => {
        closed.push(options.id!);
        tell();
        return true;
      }),
    };
  }

  beforeEach(() => {
    created = [];
    closed = [];
    const controller = {create: async (options: ModalOptions) => {
      created.push(options);
      return fakeModal(options);
    }};
    service = new ModalService(controller as unknown as ModalController);
  });

  const open = (id: string) => service.openFullScreen({component: ScreenComponent, id});

  it('opens a sheet with the options every sheet has, and those of its own', async () => {
    const modal = await service.openSheet({component: ScreenComponent, expandToScroll: false});
    expect(created).toEqual([{component: ScreenComponent, ...SHEET_OPTIONS, expandToScroll: false}]);
    expect(modal.present).toHaveBeenCalledTimes(1);
  });

  it('opens a full-screen modal, without the options of a sheet', async () => {
    const modal = await service.openFullScreen({component: ScreenComponent, cssClass: 'fullscreen-modal'});
    expect(created).toEqual([{component: ScreenComponent, cssClass: 'fullscreen-modal'}]);
    expect(modal.present).toHaveBeenCalledTimes(1);
  });

  it('closes the latest one, then runs what comes after it', async () => {
    await open('first');
    await open('second');
    await service.dismiss(() => closed.push('after'));
    expect(closed).toEqual(['second', 'after']);
    await service.dismiss();
    expect(closed).toEqual(['second', 'after', 'first']);
  });

  it('forgets one that closed by itself, such as a sheet that was swiped down', async () => {
    await open('first');
    const swiped = await open('second');
    await swiped.dismiss();
    await service.dismiss();
    expect(closed).toEqual(['second', 'first']);
  });

  it('forgets one that closed below another', async () => {
    const first = await open('first');
    await open('second');
    await first.dismiss();
    await service.dismissAll();
    expect(closed).toEqual(['first', 'second']);
  });

  it('closes all of them, the latest first', async () => {
    await open('first');
    await open('second');
    await service.dismissAll();
    expect(closed).toEqual(['second', 'first']);
  });

  it('still runs what comes after when nothing is open', async () => {
    const after = jasmine.createSpy();
    await service.dismiss(after);
    expect(after).toHaveBeenCalledTimes(1);
  });
});
