import { Injectable } from '@angular/core';

export const DEFAULT_MAP_TILT = 40; // degrees
const MAP_TILT_KEY = 'rw.mapTilt';

// Settings that belong to this device only, kept in localStorage and never sent to the API
@Injectable({
  providedIn: 'root'
})
export class DeviceSettingsService {

  get mapTilt(): number {
    const raw = localStorage.getItem(MAP_TILT_KEY);
    const stored = Number(raw);
    if (raw === null || raw === '' || Number.isNaN(stored)) return DEFAULT_MAP_TILT;
    return Math.min(60, Math.max(0, stored));
  }

  set mapTilt(degrees: number) {
    localStorage.setItem(MAP_TILT_KEY, String(degrees));
  }
}
