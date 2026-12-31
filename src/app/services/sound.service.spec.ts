import {TestBed} from '@angular/core/testing';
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

  it('follows the sound preference, and is silent before login', () => {
    expect(service.isSoundEnabled()).toBeFalsy();
    userService.activeUser = {preferences: {sound: true}};
    expect(service.isSoundEnabled()).toBeTrue();
    userService.activeUser = {preferences: {sound: false}};
    expect(service.isSoundEnabled()).toBeFalse();
  });
});
