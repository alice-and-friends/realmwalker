import {CUSTOM_ELEMENTS_SCHEMA} from "@angular/core";
import {fakeAsync, flushMicrotasks, TestBed, tick} from '@angular/core/testing';
import {CountdownPipe} from "../../countdown.pipe";
import {UserService} from "../../services/user.service";
import {MapMarkerComponent} from './map-marker.component';
import {LocationStatus, LocationType} from "../../models/realm-location";

describe('MapMarkerComponent', () => {
  let marker: MapMarkerComponent;
  let answers: Record<string, { resolve: (response: any) => void, reject: (error: Error) => void }>;
  let fetchSpy: jasmine.Spy;

  const MONSTER = '/assets/icon/monster/giant-spider.svg';
  const BATTLE_SITE = '/assets/icon/location/battle-site.svg';

  beforeEach(() => {
    answers = {};
    fetchSpy = spyOn(window, 'fetch').and.callFake(((url: string) =>
      new Promise((resolve, reject) => answers[url] = {resolve, reject})) as any);
    marker = new MapMarkerComponent({bypassSecurityTrustHtml: (html: string) => html} as any, {} as any);
    marker.location = monsterSpawn(LocationStatus.Active);
    marker.ngOnInit();
  });

  function monsterSpawn(status: LocationStatus): any {
    return {id: 'monster-spawn-1', type: LocationType.MonsterSpawn, name: 'Giant Spider', level: 2, status};
  }

  function load(url: string, id: string) {
    answers[url].resolve({text: () => Promise.resolve(`<svg id="${id}" xmlns="http://www.w3.org/2000/svg"><path/></svg>`)});
    flushMicrotasks();
  }

  function defeat() {
    marker.location = monsterSpawn(LocationStatus.Defeated);
    marker.drawIcon();
  }

  it('turns a beaten monster into a battle site, and keeps the old icon until then', fakeAsync(() => {
    load(MONSTER, 'monster');
    expect(marker.dynamicSvg as string).toContain('id="monster"');

    defeat();
    expect(marker.dynamicSvg as string).toContain('id="monster"');

    load(BATTLE_SITE, 'site');
    expect(marker.dynamicSvg as string).toContain('id="site"');
    expect(marker.dynamicSvg as string).toContain('#3880ff');
  }));

  it('ignores the old icon if it loads last', fakeAsync(() => {
    defeat();
    load(BATTLE_SITE, 'site');
    load(MONSTER, 'monster');
    expect(marker.dynamicSvg as string).toContain('id="site"');
  }));

  it('loads the icon only when it changes', () => {
    marker.location = monsterSpawn(LocationStatus.Active);
    marker.drawIcon();
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it('tries again after a failure', fakeAsync(() => {
    spyOn(console, 'warn');
    answers[MONSTER].reject(new Error('offline'));
    flushMicrotasks();
    marker.drawIcon();
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  }));

  // As HomePage updates it
  it('shows the countdown that the last map data asks for', fakeAsync(() => {
    TestBed.configureTestingModule({
      declarations: [MapMarkerComponent, CountdownPipe],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
      providers: [{provide: UserService, useValue: {}}],
    });
    const fixture = TestBed.createComponent(MapMarkerComponent);
    const show = (status: LocationStatus, seconds?: number) => {
      fixture.componentInstance.location = {
        ...monsterSpawn(status), expiresAt: seconds === undefined ? undefined : new Date(Date.now() + seconds * 1_000),
      };
      fixture.changeDetectorRef.detectChanges();
      return fixture.nativeElement.querySelector('.marker-timer')?.textContent;
    };
    expect(show(LocationStatus.Active, 60)).toBe('01:00');
    tick(2_000);
    expect(show(LocationStatus.Active, 600)).toBe('10:00');
    expect(show(LocationStatus.Defeated)).toBeUndefined();
    tick(700_000);
    expect(show(LocationStatus.Defeated, 300)).toBe('05:00');
    fixture.destroy();
  }));
});
