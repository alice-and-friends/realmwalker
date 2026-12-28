import {Injectable} from '@angular/core';
import {ModalController, ModalOptions} from '@ionic/angular/lazy';
import {SHEET_OPTIONS} from '../components/modals/sheet.component';

// Opens modals and keeps a list of the open ones, so that any screen can close the latest one or all of them
@Injectable({
  providedIn: 'root'
})
export class ModalService {
  private modals: HTMLIonModalElement[] = [];

  constructor(private modalCtrl: ModalController) { }

  // Slides up over part of the screen. For a component with <app-sheet> in it, or a header of its own
  async openSheet(options: ModalOptions): Promise<HTMLIonModalElement> {
    return this.open({...SHEET_OPTIONS, ...options});
  }

  // For a component with <app-full-screen-modal> in it, or a header of its own
  async openFullScreen(options: ModalOptions): Promise<HTMLIonModalElement> {
    return this.open(options);
  }

  // For anything else. It is on the list from here on, but not on the screen: call present() on it.
  async new(modalOpts: ModalOptions): Promise<HTMLIonModalElement> {
    try {
      const modal = await this.modalCtrl.create({
        ...modalOpts
      });
      this.modals.push(modal);
      // However it closes: swiped down, a tap beside it, Back on Android
      void modal.onDidDismiss().then(() => this.modals = this.modals.filter(other => other !== modal));
      return modal;
    }
    catch (error) {
      console.error('Error creating modal:', error);
      throw error; // Re-throwing error if you need further handling in the calling code
    }
  }

  async dismiss(callback = () => {}) {
    const modal = this.modals.pop();
    await modal?.dismiss('cancel').catch((error: Error) => console.error('Error closing modal', error));
    callback()
  }

  async dismissAll() {
    while(this.modals.length) {
      await this.dismiss();
    }
  }

  private async open(options: ModalOptions): Promise<HTMLIonModalElement> {
    const modal = await this.new(options);
    await modal.present();
    return modal;
  }
}
