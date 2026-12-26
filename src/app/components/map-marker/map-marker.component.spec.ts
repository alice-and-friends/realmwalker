import {fakeAsync, flushMicrotasks} from '@angular/core/testing';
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
    marker.location = dungeon(LocationStatus.Active);
    marker.ngOnInit();
  });

  function dungeon(status: LocationStatus): any {
    return {id: 'dungeon-1', type: LocationType.Dungeon, name: 'Giant Spider', level: 2, status};
  }

  function load(url: string, id: string) {
    answers[url].resolve({text: () => Promise.resolve(`<svg id="${id}" xmlns="http://www.w3.org/2000/svg"><path/></svg>`)});
    flushMicrotasks();
  }

  function defeat() {
    marker.location = dungeon(LocationStatus.Defeated);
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
    marker.location = dungeon(LocationStatus.Active);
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
});
