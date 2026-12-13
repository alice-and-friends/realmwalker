import { Injectable, NgZone } from '@angular/core';
import {Geolocation, PermissionStatus, Position, PositionOptions} from "@capacitor/geolocation";
import {Capacitor} from "@capacitor/core";
import {BehaviorSubject, filter, firstValueFrom, of, timeout} from "rxjs";

export interface PlayerPosition {
  lat: number;
  lng: number;
  accuracy: number;
  heading: number | null;
  speed: number | null;
  timestamp: number;
}

// TODO: Review doc https://v17.angular.io/guide/observables
@Injectable({
  providedIn: 'root'
})
export class LocationService {
  private initialized = false
  private watcher: any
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
    maximumAge: 30 * 1_000,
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
      this.permissionsOK = false;
      this.permissionError = err.message;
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
    await this.testPermissions()
    if (!this.permissionsOK) {
      console.error('Abort trackUserLocation, permissions do not check out')
      return
    }

    console.debug('Location service starting to track')
    try {
      this.watcher = Geolocation.watchPosition(
        this.positionOptions,
        (position, err) => {
          if (err) {
            console.error(err)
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

  public stopTracking() {
    Geolocation.clearWatch({ id: this.watcher });
    this.tracking = false;
  }
}
