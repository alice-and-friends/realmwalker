import {ChangeDetectionStrategy, Component, Input} from '@angular/core';
import {LootContainer} from "../../../models/loot-container";

// What the player took from the monster. It is in the inventory already.
@Component({
  selector: 'app-battle-loot',
  templateUrl: './battle-loot.component.html',
  styleUrls: ['./battle-loot.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
export class BattleLootComponent {
  @Input({required: true}) loot!: LootContainer;
  @Input({required: true}) from!: string; // The name of the monster
  @Input() compact = false; // In little space, where the list scrolls by itself
}
