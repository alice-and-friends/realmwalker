import { Injectable, NgZone } from '@angular/core';
import {Geolocation, PermissionStatus, Position, PositionOptions} from "@capacitor/geolocation";
import {Capacitor} from "@capacitor/core";
import {App} from "@capacitor/app";
import {BehaviorSubject, filter, firstValueFrom, of, timeout} from "rxjs";

export interface PlayerPosition {
  lat: number;
  lng: number;
  accuracy: number;
  heading: number | null;
  speed: number | null;
  timestamp: number;
}

// Fixes that move less than this many metres from the last one are ignored
export const MIN_MOVEMENT_METERS = 2;

export function distanceInMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => deg * Math.PI / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(a));
}

// TODO: Review doc https://v17.angular.io/guide/observables
@Injectable({
  providedIn: 'root'
})
export class LocationService {
  private initialized = false
  private watcher: Promise<string> | undefined
  private lifecycleListenersAdded = false
  private retry: ReturnType<typeof setTimeout> | undefined
  public retryDelayMs = 5_000
  private stops = 0 // Tells work begun before a stop that it is out of date
  public permissionsOK: boolean | undefined
  public permissionError: string | undefined
  public tracking: boolean = false;
  public latitude: any;
  public longitude: any;
  public location: Position | undefined;
  public position$ = new BehaviorSubject<PlayerPosition | undefined>(undefined);
  public positionOptions:PositionOptions = {
    enableHighAccuracy: true,
    // Note for future self: If you encounter a lot of issues with timeouts, try removing the two lines below (timeout and maximumAge)
    timeout: 10 * 1_000,
    maximumAge: 3 * 1_000,
  }

  constructor(public ngZone: NgZone) {}

  // Resolves with the first known position, or undefined if none arrives in time
  firstFix(timeoutMs = 10_000): Promise<PlayerPosition | undefined> {
    return firstValueFrom(this.position$.pipe(
      filter((position): position is PlayerPosition => !!position),
      timeout({first: timeoutMs, with: () => of(undefined)}),
    ));
  }

  private emitPosition(position: Position) {
    const last = this.position$.value;
    if (last && distanceInMeters(last.lat, last.lng, position.coords.latitude, position.coords.longitude) < MIN_MOVEMENT_METERS) {
      return;
    }
    this.position$.next({
      lat: position.coords.latitude,
      lng: position.coords.longitude,
      accuracy: position.coords.accuracy,
      heading: position.coords.heading ?? null,
      speed: position.coords.speed ?? null,
      timestamp: position.timestamp,
    });
  }

  isOperational() {
    return !!this.latitude && !!this.longitude;
  }

  async init(): Promise<void> {
    if (this.initialized) return; // Prevent multiple initializations

    console.log('⏳ Initializing location service...');

    if (await this.permissionsGranted()) {
      console.debug('✅ Geolocation permissions OK')
      await this.trackUserLocation();
    }

    console.log('✅ Location service initialized!');
    this.initialized = true;
  }

  // public async init() {
  //   console.debug('Initializing Location Service')
  //   if (await this.permissionsGranted()) {
  //     console.debug('Geolocation permissions OK ✅')
  //     await this.trackUserLocation();
  //   }
  //   return this.isOperational();
  // }

  private async testPermissions() {
    console.debug('Testing location permissions...')
    try {
      const position = await Geolocation.getCurrentPosition(this.positionOptions)
      this.ngZone.run(() => {
        this.latitude = position.coords.latitude;
        this.longitude = position.coords.longitude;
        this.emitPosition(position);
      })
      this.permissionsOK = true;
      console.debug('Location permissions OK ✅')
    }
    catch(err: any) {
      // A slow first fix also ends up here, and says nothing about permissions
      this.permissionsOK = await this.permissionsGranted().catch(() => false);
      if (!this.permissionsOK) this.permissionError = err.message;
      console.error(err)
    }
  }

  public async permissionsGranted() {
    const test:PermissionStatus = await Geolocation.checkPermissions()
    return test.location === 'granted'
  }

  public async setup() {
    if (Capacitor.isNativePlatform()) {
      try {
        const test:PermissionStatus = await Geolocation.requestPermissions({ permissions: ['location'] })
        const granted = (test.location === 'granted')
        this.permissionsOK = granted
        return await this.trackUserLocation();
      }
      catch (err: any) {
        console.error(err)
        this.permissionsOK = false
        this.permissionError = err.message
        return false
      }
    }
    else {
      // Web setup
      return await this.trackUserLocation();
    }
  }

  public async requestPermissions() {
    try {
      if (Capacitor.isNativePlatform()) {
        const test:PermissionStatus = await Geolocation.requestPermissions({ permissions: ['location'] })
        const granted = (test.location === 'granted')
        this.permissionsOK = granted
        return granted
      } else {
        return await this.trackUserLocation();
      }
    }
    catch (err: any) {
      console.error(err)
      this.permissionsOK = false
      this.permissionError = err.message
      return false
    }
  }

  public async trackUserLocation() {
    const stops = this.stops
    await this.testPermissions()
    if (!this.permissionsOK) {
      console.error('Abort trackUserLocation, permissions do not check out')
      return
    }

    this.addLifecycleListeners();
    if (this.tracking || stops !== this.stops) return;

    console.debug('Location service starting to track')
    try {
      this.watcher = Geolocation.watchPosition(
        this.positionOptions,
        (position, err) => {
          if (stops !== this.stops) return // A stopped watch can still report
          if (err) {
            console.error(err)
            this.restartTracking()
            return
          }
          if (!position?.coords) {
            console.error('Position.coors is falsy', position)
            return
          }
          this.ngZone.run(() => {
            this.latitude = position.coords.latitude;
            this.longitude = position.coords.longitude;
            this.emitPosition(position);
            console.debug(`Position changed to ${this.latitude}, ${this.longitude}`)
          })
        }
      )
      this.tracking = true;
    }
    catch (err) {
      console.error(err)
    }
  }

  // The plugin drops a watch that fails, so it takes a new one to keep following the player
  private restartTracking() {
    void this.stopTracking(); // Not awaited, so that a stop arriving meanwhile cancels the retry below
    this.retry = setTimeout(() => void this.trackUserLocation(), this.retryDelayMs);
  }

  public async stopTracking() {
    this.stops++;
    clearTimeout(this.retry);
    const watcher = this.watcher;
    this.watcher = undefined;
    this.tracking = false;
    if (watcher) {
      // A watch that failed is already gone on native, and clearing it again is refused
      await Geolocation.clearWatch({ id: await watcher }).catch(err => console.debug(err));
    }
  }

  // Pause GPS while the app is in the background on native, and pick it up again on return
  private addLifecycleListeners() {
    if (this.lifecycleListenersAdded || !Capacitor.isNativePlatform()) return;
    this.lifecycleListenersAdded = true;

    void App.addListener('pause', () => {
      console.debug('App paused, stopping location tracking');
      void this.stopTracking();
    });
    void App.addListener('resume', () => {
      console.debug('App resumed, restarting location tracking');
      void this.trackUserLocation();
    });
  }
}
