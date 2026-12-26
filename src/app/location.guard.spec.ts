import {TestBed} from '@angular/core/testing';
import {Router, UrlTree} from '@angular/router';
import {locationGuard} from './location.guard';
import {LocationService} from './services/location.service';

describe('locationGuard', () => {
  const start = new UrlTree();
  let location: { latitude?: number, longitude?: number };
  let router: jasmine.SpyObj<Router>;

  beforeEach(() => {
    location = {};
    router = jasmine.createSpyObj('Router', ['parseUrl']);
    router.parseUrl.and.returnValue(start);
    TestBed.configureTestingModule({
      providers: [
        {provide: LocationService, useValue: location},
        {provide: Router, useValue: router},
      ],
    });
  });

  const run = () => TestBed.runInInjectionContext(() => locationGuard());

  it('lets a player with a known position through', () => {
    location.latitude = 59.9;
    location.longitude = 10.7;
    expect(run()).toBeTrue();
  });

  it('sends a player without a position to the start screen', () => {
    expect(run()).toBe(start);
    expect(router.parseUrl).toHaveBeenCalledOnceWith('/');
  });
});
