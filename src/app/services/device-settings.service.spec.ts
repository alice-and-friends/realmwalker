import {DeviceSettingsService} from "./device-settings.service";

describe('DeviceSettingsService conditionDisplay', () => {
  const key = 'rw.conditionDisplay';
  beforeEach(() => localStorage.removeItem(key));
  afterEach(() => localStorage.removeItem(key));

  it('is below the HP bar by default, also for a value that no longer exists', () => {
    expect(new DeviceSettingsService().conditionDisplay).toBe('below');
    localStorage.setItem(key, 'elsewhere');
    expect(new DeviceSettingsService().conditionDisplay).toBe('below');
  });

  it('is remembered on this device', () => {
    new DeviceSettingsService().conditionDisplay = 'inside';
    expect(new DeviceSettingsService().conditionDisplay).toBe('inside');
  });
});
