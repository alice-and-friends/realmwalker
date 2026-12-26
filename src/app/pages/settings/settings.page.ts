import {Component} from '@angular/core';
import {UserService} from "../../services/user.service";
import {User} from "../../models/user";
import {Router} from "@angular/router";
import {AnalyticsService} from "../../services/analytics.service";
import {ModalService} from "../../services/modal.service";
import {SoundAsset, SoundService} from "../../services/sound.service";
import {
  CONDITION_DISPLAY_OPTIONS,
  ConditionDisplay,
  DeviceSettingsService,
  MAP_TILT_OPTIONS,
  MapTilt,
} from "../../services/device-settings.service";
import {MapService} from "../../services/map.service";

@Component({
    selector: 'app-settings',
    templateUrl: './settings.page.html',
    styleUrls: ['./settings.page.scss'],
    standalone: false
})
export class SettingsPage {
  settings: any = {};
  activeUser: User | undefined;
  mapTilt: MapTilt;
  mapTiltOptions = MAP_TILT_OPTIONS;
  conditionDisplay: ConditionDisplay;
  conditionDisplayOptions = CONDITION_DISPLAY_OPTIONS;

  constructor(
    public userService: UserService,
    protected modalService: ModalService,
    private analytics: AnalyticsService,
    private router: Router,
    private soundService: SoundService,
    private deviceSettings: DeviceSettingsService,
    private mapService: MapService,
  ) {
    this.activeUser = userService.activeUser
    this.mapTilt = deviceSettings.mapTilt
    this.conditionDisplay = deviceSettings.conditionDisplay
  }

  onMapTiltChange(event: any) {
    this.mapTilt = event.detail.value;
    this.deviceSettings.mapTilt = this.mapTilt;
    this.mapService.setPitch(this.deviceSettings.mapTiltDegrees);
  }

  // The map page reads the setting live
  onConditionDisplayChange(event: any) {
    this.conditionDisplay = event.detail.value;
    this.deviceSettings.conditionDisplay = this.conditionDisplay;
  }

  onCheckboxChange(settingKey: string, event: any) {
    if (settingKey === 'sound' && event.detail.checked) {
      void this.soundService.playSound(SoundAsset.Click);
    }
    this.userService.updatePreference(settingKey, event.detail.checked);
  }

  onSelectChange(settingKey: string, event: any) {
    this.userService.updatePreference(settingKey, event.detail.value);
  }

  async logout() {
    await this.modalService.dismissAll();
    this.analytics.events.logout()
    this.userService.logoutAndRedirect();
  }

  async close() {
    await this.modalService.dismiss()
  }

  goToMainMenu() {
    void this.close()
    void this.router.navigate(['/main-menu'])
  }

  goToCredits() {
    void this.close()
    void this.router.navigate(['/credits'])
  }
}
