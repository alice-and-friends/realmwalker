import {Component, OnDestroy, OnInit} from '@angular/core';
import {HttpErrorResponse} from "@angular/common/http";
import {Subscription} from "rxjs";
import {MonsterSpawn} from "../../../../models/monster-spawn";
import {LocationStatus} from "../../../../models/realm-location";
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
    selector: 'app-monster-spawn-modal',
    templateUrl: './monster-spawn-modal.component.html',
    styleUrls: ['./monster-spawn-modal.component.scss'],
    standalone: false
})
export class MonsterSpawnModalComponent extends AbstractLocationModalComponent implements OnInit, OnDestroy {
  changeEquipment!: Function
  openInventory!: Function
  loadingBattle: boolean = false
  private startingBattle: Subscription | undefined

  async loadData() {
    this.loading = true;
    this.api.getMonsterSpawn(this.locationId).subscribe({
      next: (data: MonsterSpawn) => {
        this.locationObject = data;
        this.loading = false
        if (this.defeated) this.refreshMap() // The marker that opened this was out of date
      },
      error: error => this.onRequestError(error, {
        gone: CANNOT_START['opponent_expired'],
        failed: 'Could not load this monster. Try again.',
      }),
    })
  }

  get defeated(): boolean {
    return this.locationObject?.status === LocationStatus.Defeated
  }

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
  override ngOnDestroy() {
    super.ngOnDestroy()
    this.startingBattle?.unsubscribe()
  }

  private openBattle(battleId: number) {
    void this.modalService.dismiss(() => void this.router.navigate(['/battle', battleId]))
  }
}
