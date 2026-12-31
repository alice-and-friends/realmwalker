import {TestBed} from '@angular/core/testing';
import {Capacitor} from '@capacitor/core';
import {SoundAsset, SoundService} from './sound.service';
import {UserService} from './user.service';

describe('SoundService', () => {
  let userService: { activeUser?: { preferences: { sound: boolean } } };
  let preload: jasmine.Spy;
  let service: SoundService;

  beforeEach(() => {
    userService = {};
    preload = spyOn(SoundService.prototype, 'preload').and.resolveTo(); // Keeps the audio plugin out of it
    TestBed.configureTestingModule({
      providers: [{provide: UserService, useValue: userService}],
    });
    service = TestBed.inject(SoundService);
  });

  it('preloads every sound', async () => {
    await new Promise(resolve => setTimeout(resolve));
    // Only this service's: one from an earlier spec can still be busy preloading
    const calls = preload.calls.all().filter(({object}) => object === service);
    expect(calls.map(({args: [id]}) => id)).toEqual(Object.values(SoundAsset));
  });

  for (const [platform, native, folder] of [['the phone apps', true, 'public/assets/sounds/'], ['the browser', false, '']] as const) {
    it(`preloads from where the files are in ${platform}`, async () => {
      spyOn(Capacitor, 'isNativePlatform').and.returnValue(native);
      preload.calls.reset();
      const fresh = TestBed.runInInjectionContext(() => new SoundService(userService as unknown as UserService));
      await new Promise(resolve => setTimeout(resolve));
      const calls = preload.calls.all().filter(({object}) => object === fresh);
      expect(calls.map(({args: [, path]}) => path)).toEqual(Object.values(SoundAsset).map(file => folder + file));
    });
  }

  it('follows the sound preference, and is silent before login', () => {
    expect(service.isSoundEnabled()).toBeFalsy();
    userService.activeUser = {preferences: {sound: true}};
    expect(service.isSoundEnabled()).toBeTrue();
    userService.activeUser = {preferences: {sound: false}};
    expect(service.isSoundEnabled()).toBeFalse();
  });
});
