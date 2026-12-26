import {Component, Input} from '@angular/core';
import {ActiveBattle} from "../../../models/user";
import {opponentWithArticle} from "../../../services/battle-title";

// On the map during a battle. A failsafe: normally the map can't be reached then, but a battle can start in another tab.
@Component({
  selector: 'app-battle-strip',
  templateUrl: './battle-strip.component.html',
  styleUrls: ['./battle-strip.component.scss'],
  standalone: false,
})
export class BattleStripComponent {
  @Input({required: true}) battle!: ActiveBattle;

  get title(): string {
    const opponent = opponentWithArticle(this.battle);
    return opponent ? `You are fighting ${opponent}` : 'You are in a battle';
  }
}
