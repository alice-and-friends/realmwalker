import {Injectable} from "@angular/core";
import {Router} from "@angular/router";
import {ModalController, Platform} from "@ionic/angular";
import {BattleResult} from "../models/battle-result";
import {Death} from "../models/user";
import {
  BattleResultModalComponent
} from "../pages/home/location-modal/dungeon-modal/battle-result-modal/battle-result-modal.component";
import {ModalService} from "./modal.service";
import {UserService} from "./user.service";

// Above modals (100) and page navigation (0)
const BACK_BUTTON_PRIORITY = 110;

const OVERLAYS = ['ion-modal', 'ion-alert', 'ion-popover', 'ion-action-sheet'];
const OVERLAY_OPENED = ['ionModalDidPresent', 'ionAlertDidPresent', 'ionPopoverDidPresent', 'ionActionSheetDidPresent'];

// Shows the death dialog while the active user is dead, on any page and instead of whatever is open there. The only
// way out of it is to respawn.
@Injectable({
  providedIn: 'root'
})
export class DeathService {
  private showing = false; // From before the dialog is created until it is gone, so there is only one
  private holds = new Set<object>();

  constructor(
    private userService: UserService,
    private modalController: ModalController,
    private modalService: ModalService,
    private router: Router,
    private platform: Platform,
  ) {}

  // Opens the dialog now or as soon as the user turns out to be dead. Returns the function that stops watching, which
  // leaves an open dialog open.
  watch(): () => void {
    const subscription = this.userService.userUpdates$.subscribe(() => this.check());
    subscription.add(this.userService.deaths$.subscribe(() => {
      this.holds.clear(); // The player tried to go on, so there is nothing left to wait for
      this.check();
    }));
    this.check();
    return () => subscription.unsubscribe();
  }

  // Keeps the dialog back, for a page that has yet to tell how the player died. Returns the function that lets it open.
  hold(): () => void {
    const hold = {};
    this.holds.add(hold);
    return () => {
      if (this.holds.delete(hold)) this.check();
    };
  }

  private get dead(): boolean {
    return !!this.userService.activeUser?.dead;
  }

  private check() {
    if (this.dead && !this.showing && !this.holds.size) void this.show();
  }

  private async show() {
    this.showing = true;
    try {
      // Not through ModalService: whoever closes the latest modal there must not close this one
      const modal = await this.modalController.create({
        component: BattleResultModalComponent,
        cssClass: 'floating-modal',
        backdropDismiss: false,
        canDismiss: false,
        componentProps: {data: deathResult(this.userService.activeUser?.death)},
      });
      if (!this.dead) {
        modal.remove();
        return;
      }
      const stopClosing = this.closeOthers(modal);
      try {
        await this.presentUntilAlive(modal);
      } finally {
        stopClosing();
      }
      await this.modalService.dismissAll();
      await this.router.navigate(['/home']);
    } catch (error) {
      console.error('Death dialog failed', error);
    } finally {
      this.showing = false;
    }
  }

  // Closes everything that is open, and what was about to open. Returns the function that stops that. The dialog doesn't
  // wait for it, so nothing that fails to close can keep it from opening.
  private closeOthers(dialog: HTMLElement): () => void {
    const close = (overlay: any) => {
      if (overlay === dialog) return;
      Promise.resolve(overlay.dismiss?.()).catch(error => console.error('Could not close', overlay, error));
    };
    const onOpened = (event: Event) => close(event.target);
    OVERLAY_OPENED.forEach(name => document.addEventListener(name, onOpened));
    document.querySelectorAll(OVERLAYS.join()).forEach(close);
    return () => OVERLAY_OPENED.forEach(name => document.removeEventListener(name, onOpened));
  }

  private async presentUntilAlive(modal: HTMLIonModalElement) {
    const closed = modal.onDidDismiss();
    const backButton = this.platform.backButton.subscribeWithPriority(BACK_BUTTON_PRIORITY, () => {});
    const updates = this.userService.userUpdates$.subscribe(() => {
      if (this.dead) return;
      modal.canDismiss = true;
      void modal.dismiss();
    });
    try {
      await modal.present();
      await closed;
    } finally {
      updates.unsubscribe();
      backButton.unsubscribe();
    }
  }
}

// For the dialog, which can show every way a battle ends
export function deathResult(death: Death | null | undefined): BattleResult {
  return {
    battleResult: {userWon: false, userDied: true, monsterDied: false},
    inventoryChanges: death ? {
      inventoryLost: undefined,
      equipmentLost: undefined,
      amuletOfLossConsumed: death.amuletUsed === 'Amulet of Loss',
      amuletOfLifeConsumed: death.amuletUsed === 'Amulet of Life',
      loot: undefined,
      itemsLost: death.itemsLost.map(({name, quantity}) => quantity > 1 ? `${quantity} × ${name}` : name),
      amuletUsed: death.amuletUsed,
    } : undefined,
    xpLevelChange: {
      xpDiff: -(death?.xpLost ?? 0),
      levelDiff: death ? death.levelAfter - death.levelBefore : 0,
      currentLevel: death?.levelAfter ?? 0,
    },
  };
}
