import {Component, OnInit} from '@angular/core';
import {ActivatedRoute, Router} from "@angular/router";
import {ApiService} from "../../services/api.service";
import {Battle} from "../../models/battle";
import {finalize} from "rxjs";

@Component({
  selector: 'app-battle',
  templateUrl: './battle.page.html',
  styleUrls: ['./battle.page.scss'],
})
export class BattlePage implements OnInit {
  public loading: boolean = true
  battleId: string | null = null
  battle?: Battle
  selectedActionId?: string;

  constructor(private router: Router, private route: ActivatedRoute, private api: ApiService) {}

  async ngOnInit() {
    this.battleId = this.route.snapshot.paramMap.get('id');
    await this.loadBattle()
  }

  async loadBattle() {
    this.loading = true;

    this.api.getBattle(this.battleId!)
      .pipe(
        finalize(() => {
          this.loading = false;
        })
      )
      .subscribe({
        next: (battle) => {
          this.battle = battle;
        },
        error: (err) => {
          console.error('Failed to load battle:', err);
        }
      });
  }

  async goToMap() {
    void this.router.navigate(['/home'])
  }

  availableActions() {
    return this.battle?.availableActions || []
  }

  submitSelectedAction() {
    if (!this.selectedActionId) return;

    this.api.submitBattleAction(this.battleId!, {
      'player_action': {
        'id': this.selectedActionId,
        // 'target_id': null,
        // 'inventory_item_id': null,
      }
    }).subscribe((battle) => {
      this.battle = battle;
    })
  }
}
