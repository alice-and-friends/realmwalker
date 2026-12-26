import { Injectable } from '@angular/core';

// Named map tilt options shown in Settings. Labels and angles are placeholders, easy to change.
export const MAP_TILT_OPTIONS = [
  { value: 'flat', label: 'Flat', degrees: 0 },
  { value: 'tilted', label: 'Tilted', degrees: 40 },
  { value: 'steep', label: 'Steep', degrees: 60 },
] as const;

export type MapTilt = typeof MAP_TILT_OPTIONS[number]['value'];
export const DEFAULT_MAP_TILT: MapTilt = 'tilted';
const MAP_TILT_KEY = 'rw.mapTiltOption';
const OLD_MAP_TILT_DEGREES_KEY = 'rw.mapTilt'; // numeric value from the earlier slider

// Where the map header shows the player's conditions
export const CONDITION_DISPLAY_OPTIONS = [
  { value: 'below', label: 'Below HP bar' },
  { value: 'inside', label: 'Inside HP bar' },
] as const;

export type ConditionDisplay = typeof CONDITION_DISPLAY_OPTIONS[number]['value'];
export const DEFAULT_CONDITION_DISPLAY: ConditionDisplay = 'below';
const CONDITION_DISPLAY_KEY = 'rw.conditionDisplay';

// Settings that belong to this device only, kept in localStorage and never sent to the API
@Injectable({
  providedIn: 'root'
})
export class DeviceSettingsService {

  constructor() {
    this.migrateOldMapTilt();
  }

  get mapTilt(): MapTilt {
    const stored = localStorage.getItem(MAP_TILT_KEY);
    return MAP_TILT_OPTIONS.find(option => option.value === stored)?.value ?? DEFAULT_MAP_TILT;
  }

  set mapTilt(tilt: MapTilt) {
    localStorage.setItem(MAP_TILT_KEY, tilt);
  }

  get mapTiltDegrees(): number {
    return MAP_TILT_OPTIONS.find(option => option.value === this.mapTilt)!.degrees;
  }

  get conditionDisplay(): ConditionDisplay {
    const stored = localStorage.getItem(CONDITION_DISPLAY_KEY);
    return CONDITION_DISPLAY_OPTIONS.find(option => option.value === stored)?.value ?? DEFAULT_CONDITION_DISPLAY;
  }

  set conditionDisplay(display: ConditionDisplay) {
    localStorage.setItem(CONDITION_DISPLAY_KEY, display);
  }

  // Turns a stored degree value from the old slider into the nearest named option, once
  private migrateOldMapTilt() {
    const old = localStorage.getItem(OLD_MAP_TILT_DEGREES_KEY);
    if (old === null) return;
    const degrees = Number(old);
    if (old !== '' && !Number.isNaN(degrees) && localStorage.getItem(MAP_TILT_KEY) === null) {
      const nearest = MAP_TILT_OPTIONS.reduce((best, option) =>
        Math.abs(option.degrees - degrees) < Math.abs(best.degrees - degrees) ? option : best);
      this.mapTilt = nearest.value;
    }
    localStorage.removeItem(OLD_MAP_TILT_DEGREES_KEY);
  }
}
