import {Component, OnInit} from '@angular/core';
import {MonsterSpawn} from "../../../../models/monster-spawn";
import {AbstractLocationModalComponent} from "../location-modal.component";
import {LootContainer} from "../../../../models/loot-container";

const GONE = 'This battle site is gone.';

@Component({
    selector: 'app-battle-site-modal',
    templateUrl: './battle-site-modal.component.html',
    styleUrls: ['./battle-site-modal.component.scss'],
    standalone: false
})
export class BattleSiteModalComponent extends AbstractLocationModalComponent implements OnInit {
  override locationObject!: MonsterSpawn
  loot?: LootContainer

  // "46 hours". Null when the API is older.
  get goneIn(): string | null {
    const goneAt = this.locationObject?.goneAt;
    if (!goneAt) return null;
    const minutes = Math.floor((goneAt.getTime() - Date.now()) / 60_000);
    if (minutes < 1) return 'less than a minute';
    return minutes < 60 ? count(minutes, 'minute') : count(Math.floor(minutes / 60), 'hour');
  }

  async loadData() {
    this.loading = true;
    this.api.getMonsterSpawn(this.locationId).subscribe({
      next: (monsterSpawn: MonsterSpawn) => {
        this.locationObject = monsterSpawn;
        this.loading = false;
      },
      error: error => this.onRequestError(error, {gone: GONE, failed: 'Could not load this battle site. Try again.'}),
    })
  }

  searchMonsterSpawn() {
    if (this.loading) return; // Tapped twice
    this.loading = true;
    this.api.searchMonsterSpawn(this.locationId).subscribe({
      next: ({loot, monsterSpawn}) => {
        this.locationObject = monsterSpawn;
        this.loot = loot;
        this.loading = false;
      },
      error: error => {
        // Searched already, e.g. when the answer to the first try got lost. The window then says so.
        if (error.status === 403) return void (this.closed || this.loadData());
        this.onRequestError(error, {gone: GONE, failed: 'Could not search this battle site. Try again.'});
      },
    })
  }
}

function count(number: number, unit: string): string {
  return `${number} ${unit}${number === 1 ? '' : 's'}`;
}
