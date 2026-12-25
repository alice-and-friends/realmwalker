import {SettingsPage} from "./settings.page";

describe('SettingsPage', () => {
  it('shows and saves where conditions are on the map', () => {
    const deviceSettings: any = {mapTilt: 'flat', conditionDisplay: 'below'};
    const page = new SettingsPage({} as any, {} as any, {} as any, {} as any, {} as any, deviceSettings, {} as any);
    expect(page.conditionDisplay).toBe('below');

    page.onConditionDisplayChange({detail: {value: 'inside'}});
    expect(page.conditionDisplay).toBe('inside');
    expect(deviceSettings.conditionDisplay).toBe('inside');
  });
});
