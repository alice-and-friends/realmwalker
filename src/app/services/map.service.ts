import { Injectable } from '@angular/core';
import * as mapboxgl from 'mapbox-gl';
import { environment as env } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class MapService {
  private map: mapboxgl.Map | undefined;
  private mapMarkers: mapboxgl.Marker[] = [];
  private playerMarker: mapboxgl.Marker | undefined;

  constructor() {
    (mapboxgl as any).accessToken = env.mapbox.accessToken;
  }

  initializeMap(containerId: string, center: [number, number], zoom: number): Promise<any> {
    return new Promise((resolve, reject) => {
      try {
        this.map = new mapboxgl.Map({
          container: containerId,
          style: env.mapbox.styleUrl,
          center: center,
          zoom: env.realmWalker.zoom,
          minZoom: env.realmWalker.minZoom,
          maxZoom: 17,
          // pitch: 40, # TODO: A user setting?
          attributionControl: false,
          interactive: true,
        });
        this.map.on('load', () => resolve(this.map));
      } catch (error) {
        reject(error);
      }
    });
  }

  addMarker(latitude: number, longitude: number, element?: HTMLElement): void {
    if (!this.map) return;

    const marker = new mapboxgl.Marker({ element })
      .setLngLat([longitude, latitude])
      .addTo(this.map);
    this.mapMarkers.push(marker);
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
    this.clearAllMarkers();
    this.playerMarker?.remove();
    this.playerMarker = undefined;
    this.map?.remove();
    this.map = undefined;
  }

  setPlayerPosition(longitude: number, latitude: number): void {
    if (!this.map) return;

    if (!this.playerMarker) {
      const element = document.createElement('div');
      element.className = 'rw-player-marker';
      this.playerMarker = new mapboxgl.Marker({ element }).setLngLat([longitude, latitude]).addTo(this.map);
    } else {
      this.playerMarker.setLngLat([longitude, latitude]);
    }
  }

  recenterOnPlayer(): void {
    if (!this.map || !this.playerMarker) return;
    this.map.easeTo({ center: this.playerMarker.getLngLat() });
  }

  resizeMap(): void {
    this.map?.resize();
  }
}
