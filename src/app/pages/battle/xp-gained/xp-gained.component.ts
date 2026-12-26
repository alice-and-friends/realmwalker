import {ChangeDetectionStrategy, Component, Input} from '@angular/core';
import {BattleRewards} from "../../../models/battle";

// The xp of a won battle
@Component({
  selector: 'app-xp-gained',
  templateUrl: './xp-gained.component.html',
  styleUrls: ['./xp-gained.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
export class XpGainedComponent {
  @Input() rewards!: BattleRewards;
  @Input() detailed = true; // False for an old battle: only the xp

  get levelUp(): boolean {
    return this.rewards.levelAfter > this.rewards.levelBefore;
  }
}
