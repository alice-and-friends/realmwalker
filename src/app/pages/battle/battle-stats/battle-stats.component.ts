import {Component, Input} from '@angular/core';
import {BattleParticipant, Condition} from "../../../models/battle-participant";
import {conditionIcon, formatStacks} from "../../../services/condition-display";

// Name, level, HP and conditions of one fighter
@Component({
  selector: 'app-battle-stats',
  templateUrl: './battle-stats.component.html',
  styleUrls: ['./battle-stats.component.scss'],
  standalone: false,
})
export class BattleStatsComponent {
  @Input({required: true}) fighter!: BattleParticipant;

  conditionIcon = conditionIcon;
  formatStacks = formatStacks;

  get percent(): number {
    if (!(this.fighter.maxHp > 0)) return 0;
    return Math.min(Math.max(this.fighter.hp / this.fighter.maxHp * 100, 0), 100);
  }

  byKey(_index: number, condition: Condition): string {
    return condition.key;
  }
}
