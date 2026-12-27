import {CommonModule} from "@angular/common";
import {NO_ERRORS_SCHEMA} from "@angular/core";
import {TestBed} from "@angular/core/testing";
import {FormsModule} from "@angular/forms";
import {Router} from "@angular/router";
import {IonicModule} from "@ionic/angular/lazy";
import {ButtonModule} from "../../components/button/button.module";
import {AnalyticsService} from "../../services/analytics.service";
import {DeviceSettingsService} from "../../services/device-settings.service";
import {MapService} from "../../services/map.service";
import {ModalService} from "../../services/modal.service";
import {SoundService} from "../../services/sound.service";
import {UserService} from "../../services/user.service";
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

  it('offers no item frames, plain ones and ones by rarity', () => {
    TestBed.configureTestingModule({
      imports: [CommonModule, FormsModule, IonicModule, ButtonModule],
      declarations: [SettingsPage],
      providers: [{provide: UserService, useValue: {activeUser: {preferences: {itemFrames: 'None'}}}},
        {provide: DeviceSettingsService, useValue: {mapTilt: 'flat', conditionDisplay: 'below'}},
        ...[ModalService, AnalyticsService, Router, SoundService, MapService].map(provide => ({provide, useValue: {}}))],
      schemas: [NO_ERRORS_SCHEMA],
    });
    const fixture = TestBed.createComponent(SettingsPage);
    fixture.detectChanges();
    const select = fixture.nativeElement.querySelector('ion-select[label="Item frames"]');
    expect([...select.querySelectorAll('ion-select-option')].map((option: any) => option.textContent.trim()))
      .toEqual(['None', 'Plain', 'Rarity']);
    expect(fixture.nativeElement.querySelector('ion-toolbar app-button.icon ion-button').getAttribute('aria-label')).toBe('Close');
  });
});
