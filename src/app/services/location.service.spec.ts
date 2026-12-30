import { TestBed } from '@angular/core/testing';

import { LocationService } from './location.service';

describe('LocationService', () => {
  let service: LocationService;
  let watches: {success: PositionCallback, error: PositionErrorCallback}[];

  const timedOut = {code: 3, message: 'Timeout expired'} as GeolocationPositionError;
  const fix = {coords: {latitude: 59.9, longitude: 10.7, accuracy: 5}, timestamp: 1} as GeolocationPosition;
  const settle = () => new Promise(resolve => setTimeout(resolve, 30));

  // The plugin's web implementation sits on the browser's own API, so that is what gets faked
  function fakeDevice(permission: PermissionState, firstPosition: 'fix' | 'timeout') {
    spyOn(navigator.permissions, 'query').and.resolveTo({state: permission} as PermissionStatus);
    spyOn(navigator.geolocation, 'getCurrentPosition').and.callFake((success, error) => {
      firstPosition === 'fix' ? success(fix) : error!(timedOut);
    });
    spyOn(navigator.geolocation, 'watchPosition').and.callFake((success, error) => watches.push({success, error: error!}));
    spyOn(navigator.geolocation, 'clearWatch');
  }

  beforeEach(() => {
    watches = [];
    TestBed.configureTestingModule({});
    service = TestBed.inject(LocationService);
    service.retryDelayMs = 0;
  });

  afterEach(() => service.stopTracking());

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('starts watching when the first fix times out but permission is granted', async () => {
    fakeDevice('granted', 'timeout');

    await service.trackUserLocation();
    await settle();

    expect(service.permissionsOK).toBeTrue();
    expect(service.permissionError).toBeUndefined();
    expect(watches.length).toBe(1);
    watches[0].success(fix);
    expect(service.position$.value?.lat).toBe(59.9);
  });

  it('reports missing permission when permission is not granted', async () => {
    fakeDevice('denied', 'timeout');

    await service.trackUserLocation();
    await settle();

    expect(service.permissionsOK).toBeFalse();
    expect(service.permissionError).toBe('Timeout expired');
    expect(watches.length).toBe(0);
  });

  it('starts a new watch after one fails', async () => {
    fakeDevice('granted', 'fix');
    await service.trackUserLocation();
    await settle();

    watches[0].error(timedOut);
    await settle();

    expect(watches.length).toBe(2);
    expect(service.tracking).toBeTrue();
  });

  it('does not restart a failed watch after tracking was stopped', async () => {
    fakeDevice('granted', 'fix');
    service.retryDelayMs = 10;
    await service.trackUserLocation();
    await settle();

    watches[0].error(timedOut);
    await service.stopTracking();
    await settle();

    expect(watches.length).toBe(1);
    expect(service.tracking).toBeFalse();
  });

  it('ignores a late error from a watch that was stopped', async () => {
    fakeDevice('granted', 'fix');
    await service.trackUserLocation();
    await settle();

    await service.stopTracking();
    watches[0].error(timedOut);
    await settle();

    expect(watches.length).toBe(1);
    expect(service.tracking).toBeFalse();
  });

  it('does not start watching when stopped while the first fix is pending', async () => {
    fakeDevice('granted', 'fix');
    const starting = service.trackUserLocation();

    await service.stopTracking();
    await starting;
    await settle();

    expect(watches.length).toBe(0);
    expect(service.tracking).toBeFalse();
  });
});
