import {Component, ComponentRef, Injector, OnDestroy, OnInit, ViewContainerRef, ViewEncapsulation} from '@angular/core';
import mapboxgl from "mapbox-gl";
import {Marker} from "mapbox-gl";
import {Subscription} from "rxjs";
import {environment as env} from "../../../environments/environment";
import {ApiService} from "../../services/api.service";
import {LocationStatus, LocationType, RealmLocation} from "../../models/realm-location";
import {MonsterSpawnModalComponent} from "./location-modal/monster-spawn-modal/monster-spawn-modal.component";
import {UserService} from "../../services/user.service";
import {DeviceSettingsService} from "../../services/device-settings.service";
import {HpRefreshService} from "../../services/hp-refresh.service";
import {Router} from "@angular/router"
import {CharacterModalComponent} from "./character-modal/character-modal.component";
import {AuthService} from "@auth0/auth0-angular";
import {NpcModalComponent} from "./location-modal/npc-modal/npc-modal.component";
import {LocationService} from "../../services/location.service";
import {BaseModalComponent} from "./location-modal/base-modal/base-modal.component";
import {ConstructionModalComponent} from "./construction-modal/construction-modal.component";
import {MapMarkerComponent} from "../../components/map-marker/map-marker.component";
import {RunestoneModalComponent} from "./location-modal/runestone-modal/runestone-modal.component";
import {SettingsPage} from "../settings/settings.page";
import {closeDrawerAnimation, openDrawerAnimation} from '../../animations/drawer.animation';
import {LeyLineModalComponent} from "./location-modal/ley-line-modal/ley-line-modal.component";
import {JournalModalComponent} from "./journal-modal/journal-modal.component";
import {RealmEvent} from "../../models/realm-event";
import {AnalyticsService} from "../../services/analytics.service";
import {ModalOptions} from "@ionic/angular/lazy";
import {ModalService} from "../../services/modal.service";
import {MapService} from "../../services/map.service";
import {RenewableModalComponent} from "./location-modal/renewable-modal/renewable-modal.component";
import {SoundAsset} from "../../services/sound.service";
import {BattleSiteModalComponent} from "./location-modal/battle-site-modal/battle-site-modal.component";

@Component({
    selector: 'app-home',
    templateUrl: 'home.page.html',
    styleUrls: ['home.page.scss'],
    encapsulation: ViewEncapsulation.None,
    standalone: false
})
export class HomePage implements OnInit, OnDestroy {
  // General ui
  presentingElement: any = null;
  modal: HTMLIonModalElement | undefined
  SoundAsset = SoundAsset;

  // Map
  map: mapboxgl.Map | undefined;
  mapMarkers: Marker[] = []
  // Markers on the map, keyed by location id (ids are unique across location types)
  markerEntries = new Map<string, { marker: Marker, componentRef: ComponentRef<MapMarkerComponent>, location: RealmLocation }>()
  // loadRealmData: any
  timer: any
  private expiryTimer: ReturnType<typeof setTimeout> | undefined
  positionSubscription: Subscription | undefined
  private stopHpRefresh: (() => void) | undefined
  // Requests for the map data can overlap: the number of the last one sent, and of the newest one shown
  private realmDataSent = 0
  private realmDataShown = 0

  // Realm data
  activeEvents: RealmEvent[] = []
  locations: RealmLocation[] = []

  constructor(
    public api: ApiService,
    public auth: AuthService,
    public location: LocationService,
    public mapService: MapService,
    public userService: UserService,
    private router: Router,
    private analytics: AnalyticsService,
    private injector: Injector,
    private modalService: ModalService,
    private viewContainerRef: ViewContainerRef,
    private hpRefresh: HpRefreshService,
    public deviceSettings: DeviceSettingsService,
  ) {
    if (!userService.loggedIn) {
      console.error('Not logged in error on home page')
      // void this.router.navigate(['/main-menu']); // TODO: Maybe handle this in a router guard or something like that
      return;
    }
  }

  mapAvailable(): boolean {
    return this.map instanceof mapboxgl.Map
  }

  applyMarkers() {
    if (!this.mapAvailable()) return;

    // Update markers in place: add new locations, drop missing ones, refresh the rest
    const seen = new Set<string>();
    const current = this.locations.filter(location => !this.isExpired(location));
    current.forEach((location: RealmLocation) => {
      seen.add(location.id);
      const entry = this.markerEntries.get(location.id);
      if (entry) {
        this.updateMarker(entry, location);
      } else {
        this.addMarker(location);
      }
    });
    this.markerEntries.forEach((entry, id) => {
      if (!seen.has(id)) this.removeMarker(id);
    });
    this.scheduleNextExpiry(current);
    console.debug('Load markers completed.')
  }

  // At the same moment as the countdown on the marker. The server can list a location for some seconds longer
  private isExpired(location: RealmLocation): boolean {
    return !!location.expiresAt && location.expiresAt.getTime() <= Date.now();
  }

  // Takes a location off the map when its countdown reaches 0, also if the map data isn't loaded again. Looks at the
  // clock every second instead of waiting the whole time, because timers stand still while the phone sleeps
  private scheduleNextExpiry(shown: RealmLocation[]) {
    clearTimeout(this.expiryTimer);
    const times = shown.flatMap(location => location.expiresAt ? [location.expiresAt.getTime()] : []);
    if (!times.length) return;

    this.expiryTimer = setTimeout(() => {
      if (shown.some(location => this.isExpired(location))) this.applyMarkers();
      else this.scheduleNextExpiry(shown);
    }, Math.min(Math.min(...times) - Date.now(), 1_000));
  }

  loadRealmData() {
    const request = ++this.realmDataSent;
    this.api.home().subscribe((data: any) => {
      if (request < this.realmDataShown) return; // A late answer must not bring a beaten monster back
      this.realmDataShown = request;
      this.activeEvents = data.events.active;
      this.locations = data.locations

      if (this.mapAvailable()) {
        this.applyMarkers();
      }
    })
  }

  ngOnInit() {
    console.debug('Init home view. User location:', this.location.latitude, this.location.longitude);

    let userLocation: [number, number] = [this.location.longitude, this.location.latitude]
    this.mapService.initializeMap('mapContainer', userLocation, 10).then((map: any) => {
      this.map = map;
      console.log('Map is fully loaded');

      this.applyMarkers();

      this.positionSubscription = this.location.position$.subscribe(position => {
        if (position) {
          this.mapService.setPlayerPosition(position.lng, position.lat);
        }
      });

      if (env.realmWalker.mapRefreshRate) {
        // Refresh map every n seconds
        this.timer = setInterval(this.loadRealmData.bind(this), env.realmWalker.mapRefreshRate * 1_000);
      }

    }).catch(error => {
      console.error('Error initializing map:', error);
    });
  }

  // Ionic keeps this page alive under others (e.g. a battle). So the map data is loaded every time it comes to the front,
  // the first time included, and HP is only refreshed while it's there
  ionViewWillEnter() {
    this.loadRealmData();
    this.stopHpRefresh = this.hpRefresh.start();
  }

  // Hidden under another page, the map can't measure itself, e.g. when the phone is rotated during a battle
  ionViewDidEnter() {
    this.mapService.fitToContainer();
  }

  ionViewWillLeave() {
    this.stopHpRefresh?.();
  }

  ngOnDestroy(): void {
    this.stopHpRefresh?.();
    clearInterval(this.timer);
    clearTimeout(this.expiryTimer);
    this.positionSubscription?.unsubscribe();
    this.clearMarkers();
    this.mapService.destroyMap();
    this.map = undefined;
  }

  clearMarkers() {
    this.mapService.clearAllMarkers();
    this.markerEntries.forEach(entry => entry.componentRef.destroy());
    this.markerEntries.clear();
  }

  updateMarker(entry: { marker: Marker, componentRef: ComponentRef<MapMarkerComponent>, location: RealmLocation }, location: RealmLocation) {
    const previous = entry.location.coordinates;
    if (previous.latitude !== location.coordinates.latitude || previous.longitude !== location.coordinates.longitude) {
      entry.marker.setLngLat([location.coordinates.longitude, location.coordinates.latitude]);
    }
    entry.location = location;
    entry.componentRef.instance.location = location;
    entry.componentRef.instance.drawIcon(); // E.g. a beaten monster becomes a battle site
    entry.componentRef.changeDetectorRef.detectChanges();
  }

  removeMarker(id: string) {
    const entry = this.markerEntries.get(id);
    if (!entry) return;
    this.mapService.removeMarker(entry.marker);
    entry.componentRef.destroy();
    this.markerEntries.delete(id);
  }

  /*
  initializeMap() {
    // Mapbox config
    (mapboxgl.accessToken as any) = env.mapbox.accessToken;
    this.map = new mapboxgl.Map({
      container: 'map',
      style: env.mapbox.styleUrl,
      zoom: 12,
      maxZoom: 18,
      // minZoom: 8,
      center: [this.location.longitude, this.location.latitude],
      attributionControl: false,
      // pitch: 60
    });

    // Navigation controls
    // this.map.addControl(new mapboxgl.NavigationControl(), 'bottom-right'); // position is optional

    // Add geolocate control to the map.
    const geolocate = new mapboxgl.GeolocateControl({
      positionOptions: {
        enableHighAccuracy: true,
      },
      fitBoundsOptions: {
        maxZoom: 16
      },
      // When active the map will receive updates to the device's location as it changes.
      trackUserLocation: true,
      // Draw an arrow next to the location dot to indicate which direction the device is heading.
      showUserHeading: true
    });
    geolocate.on("error", () => {
      // Fallback solution taken from here: https://github.com/mapbox/mapbox-gl-js/issues/9680
      console.warn('geolocate failed, going with flyTo fallback')
      if (this.location.latitude && this.location.longitude) {
        // @ts-ignore
        this.map.flyTo(
          {
            center: [
              this.location.longitude,
              this.location.latitude
            ],
            zoom: 15,
            bearing: 0
          }
        );
      }
    });
    this.map.addControl(
      geolocate,
      'bottom-right'
    );
    this.map.on('load', () => {
      setTimeout(() => {
        console.log('trigger geolocate', this.location.latitude, this.location.longitude)
        geolocate.trigger()
      }, 1000)
    })

    // Add markers to the map.
    this.loadRealmData = () => {
      this.api.home().subscribe((data: any) => {
        // Events
        this.activeEvents = data.events.active;

        // Map
        this.mapMarkers.forEach((marker) => marker.remove())
        this.mapMarkers = []
        data.locations.forEach((location: RealmLocation) => {
          this.addMarker(location);
        });
        console.debug('Load markers completed.')
      })
    }
    this.loadRealmData();
    if (env.realmWalker.mapRefreshRate) {
      // Refresh map every n seconds
      this.timer = setInterval(this.loadRealmData, env.realmWalker.mapRefreshRate * 1_000);
    }
  }
  */

  async openLocationModal(location: RealmLocation) {
    this.analytics.events.viewLocation({location: location})

    const modalComponentMap: { [key in LocationType]?: any } = {
      [LocationType.Base]: BaseModalComponent,
      [LocationType.MonsterSpawn]: (() => {
        switch(location.status) {
          case LocationStatus.Active:
            return MonsterSpawnModalComponent;
          case LocationStatus.Defeated:
            return BattleSiteModalComponent;
          default:
            return false;
        }
      })(),
      [LocationType.LeyLine]: LeyLineModalComponent,
      [LocationType.Npc]: NpcModalComponent,
      [LocationType.Renewable]: RenewableModalComponent,
      [LocationType.Runestone]: RunestoneModalComponent,
      // Extend with other mappings as necessary
    };

    const component = modalComponentMap[location.type];
    if (!component) {
      throw new Error(`No modal component mapped for location type: ${location.type}`);
    }

    const modalOpts: ModalOptions = {
      component: component,
      componentProps: {
        modal: this.modal,
        refreshMap: () => this.loadRealmData(),
        locationId: location.id,
        changeEquipment: async () => {
          await this.modalService.dismiss();
          await this.openCharacterModal(() => {
            void this.openLocationModal(location)
          })
        },
        openInventory: async () => {
          await this.modalService.dismissAll();
          await this.openInventoryModal();
        },
      },
    }

    // The finds scroll above the button, however far the sheet is open
    if (location.type === LocationType.MonsterSpawn && location.status === LocationStatus.Defeated) modalOpts.expandToScroll = false;

    const isSheet = location.type === LocationType.MonsterSpawn || location.type === LocationType.LeyLine;
    this.modal = isSheet ? await this.modalService.openSheet(modalOpts) : await this.modalService.openFullScreen(modalOpts);
  }

  async openInventoryModal() {
    await this.openCharacterModal()
  }

  async openJournalModal() {
    this.modal = await this.modalService.openFullScreen({ component: JournalModalComponent });
  }

  async openCharacterModal(dismissCallback:any=null) {
    this.modal = await this.modalService.openFullScreen({
      component: CharacterModalComponent,
      componentProps: {
        dismissCallback: dismissCallback
      },
    });
  }

  async openConstructionModal() {
    this.modal = await this.modalService.new({
      component: ConstructionModalComponent,
      cssClass: 'floating-modal',
      showBackdrop: true,
      backdropDismiss: false,
      componentProps: {
        openBaseModal: async () => {
          await this.modal?.dismiss();
          const modalOpts: ModalOptions = {
            component: BaseModalComponent,
            componentProps: {
              refreshMap: () => this.loadRealmData(),
              createLocation: true, // This tells the modal controller that it needs to create a new base
            },
          }
          this.modal = await this.modalService.openFullScreen(modalOpts);
        }
      }
    });
    await this.modal.present();
  }

  toggleLookAround() {
    this.mapService.toggleLookAround();
  }

  async handleMarkerClick(location: RealmLocation) {
    await this.openLocationModal(location)
  }

  addMarker(location: any) {
    if (!this.mapAvailable()) {
      throw('this.map is not an instance of mapboxgl.Map')
    }

    // Create the component instance
    const componentRef = this.viewContainerRef.createComponent(MapMarkerComponent, {injector: this.injector});
    componentRef.instance.location = location;
    componentRef.instance.onClick = this.handleMarkerClick.bind(this);

    const domElement = (componentRef.location.nativeElement as HTMLElement);

    const marker = this.mapService.addMarker(location.coordinates.latitude, location.coordinates.longitude, domElement);
    if (!marker) {
      componentRef.destroy();
      return;
    }
    this.markerEntries.set(location.id, { marker, componentRef, location });
  }

  async openSettings() {
    this.modal = await this.modalService.new({
      component: SettingsPage,
      cssClass: 'settings-drawer-modal',
      enterAnimation: openDrawerAnimation,
      leaveAnimation: closeDrawerAnimation,
    });
    await this.modal.present();
  }
}
