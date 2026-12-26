import {Component, OnInit} from '@angular/core';
import {Dungeon} from "../../../../models/dungeon";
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
  override locationObject!: Dungeon
  loot?: LootContainer

  async loadData() {
    this.loading = true;
    this.api.getDungeon(this.locationId).subscribe({
      next: (dungeon: Dungeon) => {
        this.locationObject = dungeon;
        this.loading = false;
      },
      error: error => this.onRequestError(error, {gone: GONE, failed: 'Could not load this battle site. Try again.'}),
    })
  }

  searchDungeon() {
    if (this.loading) return; // Tapped twice
    this.loading = true;
    this.api.searchDungeon(this.locationId).subscribe({
      next: ({loot, dungeon}) => {
        this.locationObject = dungeon;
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
