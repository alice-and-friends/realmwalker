import {Component, ViewEncapsulation} from "@angular/core";
import {TestBed} from "@angular/core/testing";
import mapboxgl from "mapbox-gl";
import {of, Subject} from "rxjs";
import {HomePage} from './home.page';
import {BaseModalComponent} from './location-modal/base-modal/base-modal.component';
import {BattleSiteModalComponent} from './location-modal/battle-site-modal/battle-site-modal.component';
import {MonsterSpawnModalComponent} from './location-modal/monster-spawn-modal/monster-spawn-modal.component';
import {LeyLineModalComponent} from './location-modal/ley-line-modal/ley-line-modal.component';
import {NpcModalComponent} from './location-modal/npc-modal/npc-modal.component';

// Only the page's styles, around the elements and classes Mapbox makes while the camera is locked (dragPan off)
@Component({
  template: `
    <div class="map" id="mapContainer">
      <div class="mapboxgl-canvas-container mapboxgl-touch-zoom-rotate"><canvas class="mapboxgl-canvas"></canvas></div>
    </div>`,
  styleUrls: ['./home.page.scss'],
  encapsulation: ViewEncapsulation.None,
  standalone: false,
})
class LockedMapComponent {}

describe('HomePage styles', () => {
  it('keep the browser from taking over a one-finger drag on the locked map', () => {
    TestBed.configureTestingModule({declarations: [LockedMapComponent]});
    const element: HTMLElement = TestBed.createComponent(LockedMapComponent).nativeElement;
    for (const selector of ['.mapboxgl-canvas-container', '.mapboxgl-canvas']) {
      expect(getComputedStyle(element.querySelector(selector)!).touchAction).toBe('none');
    }
  });
});

describe('HomePage', () => {
  let page: HomePage;
  let api: any;
  let requests: Subject<any>[];
  let mapService: any;
  let instance: any;
  let modalService: any;

  beforeEach(() => {
    requests = [];
    api = {
      home: () => {
        const request = new Subject<any>();
        requests.push(request);
        return request;
      },
    };
    mapService = {
      initializeMap: () => new Promise(() => {}), // The map itself never loads here
      addMarker: jasmine.createSpy().and.returnValue({setLngLat: jasmine.createSpy()}),
      removeMarker: jasmine.createSpy(),
      fitToContainer: jasmine.createSpy(),
    };
    instance = {drawIcon: jasmine.createSpy()};
    const viewContainerRef = {
      createComponent: () => ({
        instance,
        location: {nativeElement: document.createElement('div')},
        changeDetectorRef: {detectChanges: () => {}},
        destroy: () => {},
      }),
    };
    modalService = {openSheet: jasmine.createSpy().and.resolveTo({}), openFullScreen: jasmine.createSpy().and.resolveTo({})};
    const hpRefresh = {start: () => () => {}};
    page = new HomePage(api as any, {} as any, {latitude: 0, longitude: 0} as any, mapService, {loggedIn: true} as any, {} as any,
      {events: {viewLocation: () => {}}} as any, {} as any, modalService, viewContainerRef as any, hpRefresh as any, {} as any);
    page.map = Object.create(mapboxgl.Map.prototype);
  });

  function answer(request: number, status: string) {
    const location = {id: 'monster-spawn-1', type: 'MonsterSpawn', status, coordinates: {latitude: 0, longitude: 0}};
    requests[request].next({events: {active: []}, locations: [location]});
  }

  it('loads the map data once when it opens, and again when the player comes back', () => {
    page.ngOnInit();
    page.ionViewWillEnter();
    expect(requests.length).toBe(1);

    page.ionViewWillLeave();
    page.ionViewWillEnter();
    expect(requests.length).toBe(2);
  });

  it('fits the map to the screen once it is visible again', () => {
    page.ionViewWillEnter();
    expect(mapService.fitToContainer).not.toHaveBeenCalled(); // Still hidden
    page.ionViewDidEnter();
    expect(mapService.fitToContainer).toHaveBeenCalledTimes(1);
  });

  it('updates the marker of a beaten monster in place', () => {
    page.ionViewWillEnter();
    answer(0, 'active');
    page.ionViewWillEnter();
    expect(page.markerEntries.size).toBe(1); // Still there while the new data loads

    answer(1, 'defeated');
    expect(instance.location.status).toBe('defeated');
    expect(instance.drawIcon).toHaveBeenCalledTimes(1);
    expect(mapService.addMarker).toHaveBeenCalledTimes(1);
    expect(mapService.removeMarker).not.toHaveBeenCalled();
  });

  it('brings back a monster that left the map, as a battle site', () => {
    page.loadRealmData();
    answer(0, 'active');
    page.loadRealmData();
    requests[1].next({events: {active: []}, locations: []});
    expect(page.markerEntries.size).toBe(0);
    expect(mapService.removeMarker).toHaveBeenCalledTimes(1);

    page.loadRealmData();
    answer(2, 'defeated');
    expect(page.markerEntries.size).toBe(1);
    expect(mapService.addMarker).toHaveBeenCalledTimes(2);
    expect(instance.location.status).toBe('defeated');
  });

  it('ignores an old answer that comes late', () => {
    page.loadRealmData();
    page.loadRealmData();
    answer(1, 'defeated');
    answer(0, 'active');
    expect(page.locations[0].status as string).toBe('defeated');
  });

  it('shows a base on the map as soon as it is built', async () => {
    modalService.new = jasmine.createSpy().and.resolveTo({present: () => {}, dismiss: () => {}});
    await page.openConstructionModal();
    await modalService.new.calls.mostRecent().args[0].componentProps.openBaseModal();

    // As Ionic does: what the window gets becomes part of the component, which calls it as its own
    const baseWindow = Object.assign(Object.create(BaseModalComponent.prototype), {
      api: {...api, createBase: () => of({}), getInventory: () => of({})},
      userService: {refresh: () => {}},
    }, modalService.openFullScreen.calls.mostRecent().args[0].componentProps);
    await baseWindow.loadData();
    expect(requests.length).toBe(1);
    requests[0].next({events: {active: []}, locations: [{id: 'base-1', type: 'Base', status: 'active', coordinates: {latitude: 0, longitude: 0}}]});

    expect([...page.markerEntries.keys()]).toEqual(['base-1']);
  });

  it('opens monsters, battle sites and ley lines as a sheet, and the other places as a full-screen modal', async () => {
    const open = (type: string, status = 'active') => page.openLocationModal({id: '1', type, status} as any);
    await open('MonsterSpawn');
    await open('MonsterSpawn', 'defeated');
    await open('LeyLine');
    expect(modalService.openSheet.calls.allArgs().map(([options]: any) => options.component))
      .toEqual([MonsterSpawnModalComponent, BattleSiteModalComponent, LeyLineModalComponent]);
    expect(modalService.openSheet.calls.allArgs().map(([options]: any) => options.expandToScroll)).toEqual([undefined, false, undefined]);
    expect(modalService.openFullScreen).not.toHaveBeenCalled();

    await open('Npc');
    expect(modalService.openFullScreen).toHaveBeenCalledOnceWith(jasmine.objectContaining({component: NpcModalComponent}));
  });

  it('closes the monster before Character opens, also when the player is quicker than the sheet', async () => {
    const calls: string[] = [];
    modalService.openSheet.and.returnValue(new Promise(() => {})); // Still sliding up
    modalService.dismiss = async () => calls.push('closed');
    modalService.openFullScreen.and.callFake(async () => calls.push('Character'));
    void page.openLocationModal({id: '1', type: 'MonsterSpawn', status: 'active'} as any);
    await modalService.openSheet.calls.mostRecent().args[0].componentProps.changeEquipment();
    expect(calls).toEqual(['closed', 'Character']);
  });
});
