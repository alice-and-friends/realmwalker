import { Injectable } from '@angular/core';
import * as mapboxgl from 'mapbox-gl';
import { environment as env } from '../../environments/environment';
import { distanceInMeters } from './location.service';
import { DeviceSettingsService } from './device-settings.service';

// Camera tunables, kept in one place while the design settles
export const CAMERA_SETTINGS = {
  pitchChangeDurationMs: 400, // ease to a new tilt from Settings (the tilt itself is a device setting)
  followDurationMs: 1_000,  // base glide time from the shown position to a new fix
  followIntervalFactor: 1.15, // glide a bit longer than the gap between fixes so the marker never stops
  followMaxFactor: 1.5,     // longest glide, as a multiple of followDurationMs
  jumpThresholdMeters: 200, // fixes further away than this snap instead of gliding
  recenterDurationMs: 600,  // ease back to the player when leaving look-around mode
};

@Injectable({
  providedIn: 'root'
})
export class MapService {
  private map: mapboxgl.Map | undefined;
  private mapMarkers: mapboxgl.Marker[] = [];
  private playerMarker: mapboxgl.Marker | undefined;

  // Camera follow state
  private locked = true;
  private recentering = false;
  private shownPosition: mapboxgl.LngLat | undefined;
  private animationFrame: number | undefined;
  private lastFixAt: number | undefined;
  private removeRotateHandler: (() => void) | undefined;

  constructor(private deviceSettings: DeviceSettingsService) {
    (mapboxgl as any).accessToken = env.mapbox.accessToken;
  }

  get cameraLocked(): boolean {
    return this.locked;
  }

  initializeMap(containerId: string, center: [number, number], zoom: number): Promise<any> {
    return new Promise((resolve, reject) => {
      try {
        this.locked = true;
        this.map = new mapboxgl.Map({
          container: containerId,
          style: env.mapbox.styleUrl,
          center: center,
          zoom: env.realmWalker.zoom,
          minZoom: env.realmWalker.minZoom,
          maxZoom: 17,
          pitch: this.deviceSettings.mapTiltDegrees,
          attributionControl: false,
          interactive: true,
        });
        this.map.on('load', () => {
          this.applyInteractionMode();
          this.removeRotateHandler = this.addRotateAroundCenterHandler();
          resolve(this.map);
        });
      } catch (error) {
        reject(error);
      }
    });
  }

  // After the window has changed size while the map was hidden. Does nothing if the size is right already.
  fitToContainer(): void {
    if (!this.map) return;
    const { clientWidth, clientHeight } = this.map.getContainer();
    const { style } = this.map.getCanvas();
    if (style.width === `${clientWidth}px` && style.height === `${clientHeight}px`) return;
    this.map.resize();
  }

  addMarker(latitude: number, longitude: number, element?: HTMLElement): mapboxgl.Marker | undefined {
    if (!this.map) return undefined;

    const marker = new mapboxgl.Marker({ element })
      .setLngLat([longitude, latitude])
      .addTo(this.map);
    this.mapMarkers.push(marker);
    return marker;
  }

  removeMarker(marker: mapboxgl.Marker): void {
    marker.remove();
    const index = this.mapMarkers.indexOf(marker);
    if (index > -1) {
      this.mapMarkers.splice(index, 1);
    }
  }

  clearAllMarkers(): void {
    this.mapMarkers.forEach(marker => marker.remove());
    this.mapMarkers = [];
  }

  destroyMap(): void {
    this.cancelAnimation();
    this.removeRotateHandler?.();
    this.removeRotateHandler = undefined;
    this.clearAllMarkers();
    this.playerMarker?.remove();
    this.playerMarker = undefined;
    this.shownPosition = undefined;
    this.lastFixAt = undefined;
    this.locked = true;
    this.recentering = false;
    this.map?.remove();
    this.map = undefined;
  }

  // Moves the player marker to a new fix: glides there, or snaps if the fix is far away.
  // While the camera is locked, the map centre follows the marker frame by frame.
  setPlayerPosition(longitude: number, latitude: number): void {
    if (!this.map) return;
    const target = new mapboxgl.LngLat(longitude, latitude);

    if (!this.playerMarker || !this.shownPosition) {
      const element = document.createElement('div');
      element.className = 'rw-player-marker';
      this.playerMarker?.remove();
      this.playerMarker = new mapboxgl.Marker({ element }).setLngLat(target).addTo(this.map);
      this.showPosition(target);
      return;
    }

    const from = this.shownPosition;
    const distance = distanceInMeters(from.lat, from.lng, target.lat, target.lng);
    this.cancelAnimation();

    if (distance > CAMERA_SETTINGS.jumpThresholdMeters) {
      this.showPosition(target);
      return;
    }

    const start = performance.now();
    const duration = this.glideDuration(start);
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      this.showPosition(new mapboxgl.LngLat(
        from.lng + (target.lng - from.lng) * t,
        from.lat + (target.lat - from.lat) * t,
      ));
      this.animationFrame = t < 1 ? requestAnimationFrame(step) : undefined;
    };
    this.animationFrame = requestAnimationFrame(step);
  }

  // Switches between the locked camera and look-around mode. Returns true when locked.
  toggleLookAround(): boolean {
    if (!this.map) return this.locked;

    if (this.locked) {
      this.locked = false;
      this.applyInteractionMode();
      return false;
    }

    this.locked = true;
    this.applyInteractionMode();
    if (this.shownPosition) {
      this.recentering = true;
      this.map.easeTo({ center: this.shownPosition, duration: CAMERA_SETTINGS.recenterDurationMs });
      this.map.once('moveend', () => {
        this.recentering = false;
        if (this.locked && this.shownPosition) {
          this.map?.jumpTo({ center: this.shownPosition });
        }
      });
    }
    return true;
  }

  setPitch(degrees: number): void {
    this.map?.easeTo({ pitch: degrees, duration: CAMERA_SETTINGS.pitchChangeDurationMs });
  }

  resizeMap(): void {
    this.map?.resize();
  }

  // Matches the glide to the measured gap between fixes, within followDurationMs..followMaxFactor×
  private glideDuration(now: number): number {
    const base = CAMERA_SETTINGS.followDurationMs;
    const interval = this.lastFixAt === undefined ? base : now - this.lastFixAt;
    this.lastFixAt = now;
    const wanted = interval * CAMERA_SETTINGS.followIntervalFactor;
    return Math.min(base * CAMERA_SETTINGS.followMaxFactor, Math.max(base, wanted));
  }

  private showPosition(position: mapboxgl.LngLat): void {
    this.shownPosition = position;
    this.playerMarker?.setLngLat(position);
    if (this.locked && !this.recentering) {
      this.map?.jumpTo({ center: position });
    }
  }

  private cancelAnimation(): void {
    if (this.animationFrame !== undefined) {
      cancelAnimationFrame(this.animationFrame);
      this.animationFrame = undefined;
    }
  }

  // Locked: no panning, zoom around the centre, one-finger/mouse drag rotates.
  // Look-around: Mapbox's normal pan and zoom.
  private applyInteractionMode(): void {
    if (!this.map) return;

    // Mapbox ignores new options on an already enabled handler, so disable first
    this.map.scrollZoom.disable();
    this.map.touchZoomRotate.disable();

    if (this.locked) {
      this.map.dragPan.disable();
      this.map.doubleClickZoom.disable();
      this.map.scrollZoom.enable({ around: 'center' });
      this.map.touchZoomRotate.enable({ around: 'center' });
    } else {
      this.map.dragPan.enable();
      this.map.doubleClickZoom.enable();
      this.map.scrollZoom.enable();
      this.map.touchZoomRotate.enable();
    }
  }

  // While locked, a single-pointer drag on the map turns it around the screen centre
  private addRotateAroundCenterHandler(): () => void {
    const canvas = this.map!.getCanvas();
    const pointers = new Set<number>();
    let lastAngle: number | undefined;

    const angleAt = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - (rect.left + rect.width / 2);
      const y = event.clientY - (rect.top + rect.height / 2);
      return Math.atan2(y, x) * 180 / Math.PI;
    };

    const onDown = (event: PointerEvent) => {
      pointers.add(event.pointerId);
      if (!this.locked || pointers.size !== 1 || (event.pointerType === 'mouse' && event.button !== 0)) {
        lastAngle = undefined;
        return;
      }
      lastAngle = angleAt(event);
      canvas.setPointerCapture(event.pointerId);
    };

    const onMove = (event: PointerEvent) => {
      if (lastAngle === undefined || !this.locked || pointers.size !== 1 || !this.map) return;
      const angle = angleAt(event);
      let delta = angle - lastAngle;
      if (delta > 180) delta -= 360;
      if (delta < -180) delta += 360;
      lastAngle = angle;
      this.map.setBearing(this.map.getBearing() - delta);
    };

    const onUp = (event: PointerEvent) => {
      pointers.delete(event.pointerId);
      lastAngle = undefined;
    };

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);

    return () => {
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
    };
  }
}
