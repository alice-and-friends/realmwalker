import { Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';
// Namespace import on purpose: the plugin's typings declare NativeAudio as both an
// interface and a const, and TypeScript 5.9 drops a named import of it as type-only.
import * as NativeAudioPlugin from '@capacitor-community/native-audio';
import {UserService} from "./user.service";

const { NativeAudio } = NativeAudioPlugin;

export enum SoundAsset {
  Click = 'click-1.mp3',
  Trade = 'coins-2.mp3',
  Error = 'error.mp3',
}

@Injectable({
  providedIn: 'root',
})
export class SoundService {
  private currentlyPlaying: boolean = false;

  constructor(private userService: UserService) {
    void this.preloadSounds();
  }

  private async preloadSounds() {
    // The phone apps look for a file from the app's own root, where the web build is in public/.
    // In the browser the plugin adds assets/sounds/ itself.
    const folder = Capacitor.isNativePlatform() ? 'public/assets/sounds/' : '';
    for (const sound of Object.values(SoundAsset)) {
      await this.preload(sound, folder + sound);
    }
    console.info('Preloaded sound assets.')
  }

  async preload(assetId: SoundAsset, assetPath: string) {
    try {
      await NativeAudio.preload({
        assetId,
        assetPath,
      });
    } catch (error) {
      console.error('Error preloading sound:', error);
    }
  }

  async playSound(assetId: SoundAsset) {
    if (!this.isSoundEnabled()) {
      return;
    }
    if (this.currentlyPlaying) {
      return;
    }
    this.currentlyPlaying = true;
    try {
      await NativeAudio.play({ assetId });
    } catch (error) {
      console.error('Error playing sound:', error);
    } finally {
      this.currentlyPlaying = false;
    }
  }

  isSoundEnabled() {
    return this.userService.activeUser?.preferences['sound'];
  }
}
