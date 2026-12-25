import {Component, OnDestroy} from '@angular/core';
import {ActivatedRoute, Router} from "@angular/router";
import {PlayerAction} from "../../models/player-action";
import {DeathService} from "../../services/death.service";
import {ModalService} from "../../services/modal.service";
import {UserService} from "../../services/user.service";
import {BattleLogModalComponent} from "./battle-log-modal/battle-log-modal.component";
import {BattleStory} from "./battle-story";

// Time to read how the battle ended before the death dialog covers it
export const DEATH_DIALOG_DELAY_MS = 1_500;

@Component({
  selector: 'app-battle',
  templateUrl: './battle.page.html',
  styleUrls: ['./battle.page.scss'],
  providers: [BattleStory],
})
export class BattlePage implements OnDestroy {
  private logModal: HTMLIonModalElement | undefined;
  private openingLog = false;
  private deathTimer: ReturnType<typeof setTimeout> | undefined;
  private releaseDeathDialog: (() => void) | undefined;

  constructor(
    public story: BattleStory,
    private router: Router,
    private route: ActivatedRoute,
    private modalService: ModalService,
    private userService: UserService,
    private deathService: DeathService,
  ) {
    this.story.requested.subscribe(() => this.releaseDeathDialog ??= this.deathService.hold());
    this.story.failed.subscribe(() => this.allowDeathDialog());
    this.story.ended.subscribe(({playerDied}) => this.onEnded(playerDied));
  }

  // Ionic can keep a page alive after leaving it, so the battle runs only while the page is in front
  ionViewWillEnter() {
    this.story.open(this.route.snapshot.paramMap.get('id')!);
  }

  ionViewWillLeave() {
    this.story.close();
    this.allowDeathDialog();
    if (this.logModal) void this.modalService.dismiss();
    this.userService.refresh(); // The map shows HP and conditions
  }

  ngOnDestroy() {
    this.story.close();
    this.allowDeathDialog();
  }

  async openLog() {
    if (this.openingLog || this.logModal) return;
    this.openingLog = true;
    this.story.setLogOpen(true);
    try {
      const modal = await this.modalService.new({
        component: BattleLogModalComponent,
        cssClass: 'fullscreen-modal',
        componentProps: {log: this.story.log},
      });
      if (!this.story.isOpen) { // Left in the meantime
        await this.modalService.dismiss(); // Off the list of modals. Never presented, so it needs removing too.
        modal.remove();
        return;
      }
      this.logModal = modal;
      await modal.present();
      await modal.onDidDismiss();
    } finally {
      this.logModal = undefined;
      this.openingLog = false;
      this.story.setLogOpen(false);
    }
  }

  goToMap() {
    if (this.story.tapsBlocked) return; // Meant for the story, which has just ended
    void this.router.navigate(['/home']);
  }

  // The death dialog waits while the story tells how the player died.
  // Asks the server about a death, because this can be an old battle, and the player may have respawned since. If it
  // doesn't answer, the map shows the dialog later.
  private onEnded(playerDied: boolean) {
    if (playerDied) this.userService.refresh();
    clearTimeout(this.deathTimer);
    this.deathTimer = setTimeout(() => this.allowDeathDialog(), DEATH_DIALOG_DELAY_MS);
  }

  private allowDeathDialog() {
    clearTimeout(this.deathTimer);
    this.releaseDeathDialog?.();
    this.releaseDeathDialog = undefined;
  }

  // Several potions share a key
  byAction(_index: number, action: PlayerAction): string {
    return `${action.key} ${action.inventoryItemId}`;
  }
}
