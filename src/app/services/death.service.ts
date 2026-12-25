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

// Shows the death dialog while the active user is dead. The only way out of it is to respawn.
@Injectable({
  providedIn: 'root'
})
export class DeathService {
  private showing = false; // From before the dialog is created until it is gone, so there is only one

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
    const updates = this.userService.userUpdates$.subscribe(() => this.check());
    this.check();
    return () => updates.unsubscribe();
  }

  private get dead(): boolean {
    return !!this.userService.activeUser?.dead;
  }

  private check() {
    if (this.dead && !this.showing) void this.show();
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
      await this.presentUntilAlive(modal);
      await this.modalService.dismissAll();
      await this.router.navigate(['/home']);
    } catch (error) {
      console.error('Death dialog failed', error);
    } finally {
      this.showing = false;
    }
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
