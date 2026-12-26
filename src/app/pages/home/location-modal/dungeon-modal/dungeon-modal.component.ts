import {Component, OnDestroy, OnInit} from '@angular/core';
import {HttpErrorResponse} from "@angular/common/http";
import {Subscription} from "rxjs";
import {Dungeon} from "../../../../models/dungeon";
import {LocationStatus} from "../../../../models/realm-location";
// import {BattlePrediction} from "../../../../models/battle-prediction";
// import {BattleResultModalComponent} from "./battle-result-modal/battle-result-modal.component";
import {isPlayerDead} from "../../../../services/http-context";
import {AbstractLocationModalComponent} from "../location-modal.component";

// Why the server didn't start a battle
const CANNOT_START: Record<string, string> = {
  player_down: 'You have no HP left. Recover before you fight.',
  opponent_down: 'This monster is already down.',
  opponent_expired: 'This monster is gone.',
  opponent_defeated: 'This monster has already been defeated.',
};

@Component({
    selector: 'app-dungeon-modal',
    templateUrl: './dungeon-modal.component.html',
    styleUrls: ['./dungeon-modal.component.scss'],
    standalone: false
})
export class DungeonModalComponent extends AbstractLocationModalComponent implements OnInit, OnDestroy {
  battleResultModal: HTMLIonModalElement | undefined
  changeEquipment!: Function
  openInventory!: Function
  // analysis: BattlePrediction | undefined
  // battleResult: any | undefined
  loadingBattle: boolean = false
  private startingBattle: Subscription | undefined

  async loadData() {
    this.loading = true;
    this.api.getDungeon(this.locationId).subscribe((data: Dungeon) => {
      this.locationObject = data;
      this.loading = false
      if (this.defeated) this.refreshMap() // The marker that opened this was out of date
    })
  }

  get defeated(): boolean {
    return this.locationObject?.status === LocationStatus.Defeated
  }

  // async analyze() {
  //   this.loading = true
  //   this.api.getBattlePrediction(this.locationId)
  //     .subscribe(async (data: BattlePrediction) => {
  //       await this.modal.setCurrentBreakpoint(0.85)
  //       this.analysis = data;
  //     })
  //     .add(() => this.loading = false)
  // }

  battle() {
    this.loading = this.loadingBattle = true
    this.startingBattle = this.api.startBattle(this.locationId)
      .subscribe({
        next: ({battleId}) => this.openBattle(battleId),
        error: (error: HttpErrorResponse) => {
          // Fighting someone else already: that battle comes first
          if (error.status === 409 && error.error?.battleId) return this.openBattle(error.error.battleId);

          this.loading = this.loadingBattle = false
          if (isPlayerDead(error)) return
          const reason: string | undefined = error.status === 422 ? error.error?.reason : undefined
          const message = error.status === 422
            ? CANNOT_START[reason ?? ''] ?? 'You can\'t start this battle right now.'
            : 'Could not start the battle. Try again.'
          void this.notifications.presentToast(message, {error: true})
          // There is nothing left to fight here, and the map doesn't know yet
          if (reason?.startsWith('opponent_')) {
            this.refreshMap()
            this.returnToMap()
          }
        },
      })
  }

  // A late answer must not close another modal and leave the map
  ngOnDestroy() {
    this.startingBattle?.unsubscribe()
  }

  private openBattle(battleId: number) {
    void this.modalService.dismiss(() => void this.router.navigate(['/battle', battleId]))
  }

  // battle() {
  //   this.analytics.events.battle({location: this.locationObject, monster: this.locationObject.monster})
  //   this.loading = true
  //   this.api.battle(this.locationId)
  //     .subscribe(async (battleResult: any) => {
  //       this.battleResult = battleResult;
  //
  //       // Display battle results
  //       this.battleResultModal = await this.modalService.new({
  //         component: BattleResultModalComponent,
  //         cssClass: 'floating-modal',
  //         showBackdrop: true,
  //         backdropDismiss: false,
  //         componentProps: {
  //           monsterName: this.locationObject!.monster.name,
  //           data: this.battleResult,
  //           dismissParentModal: this.returnToMap,
  //           openInventory: this.openInventory,
  //         }
  //       });
  //       await this.battleResultModal.present();
  //     })
  //     .add(() => {
  //       this.loading = false
  //       this.refreshMap();
  //     })
  // }
}
