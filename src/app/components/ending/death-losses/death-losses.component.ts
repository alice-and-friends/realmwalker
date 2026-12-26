import {ChangeDetectionStrategy, Component, Input} from '@angular/core';
import {Death} from "../../../models/user";

const AMULET_OF_LIFE = 'Amulet of Life'; // Nothing is lost
const AMULET_OF_LOSS = 'Amulet of Loss'; // The items are kept

// What a death cost. Empty when that isn't known.
@Component({
  selector: 'app-death-losses',
  templateUrl: './death-losses.component.html',
  styleUrls: ['./death-losses.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
export class DeathLossesComponent {
  @Input() death: Death | null | undefined;

  // The first line, because it explains the others
  get amuletText(): string {
    const amulet = this.death?.amuletUsed;
    return !amulet || amulet === AMULET_OF_LOSS
      ? 'You were not wearing an amulet of life.'
      : `Your ${amulet.toLowerCase()} was used up.`;
  }

  get itemsKept(): boolean {
    return this.death?.amuletUsed === AMULET_OF_LOSS;
  }

  get demoted(): boolean {
    return !!this.death && this.death.levelAfter < this.death.levelBefore;
  }

  get nothingLost(): boolean {
    const death = this.death!;
    return death.amuletUsed === AMULET_OF_LIFE
      || !(death.xpLost > 0 || this.demoted || death.itemsLost.length || this.itemsKept);
  }

  // Between two items: "A and B", "A, B, and C"
  separator(index: number): string {
    const count = this.death!.itemsLost.length;
    if (index === count - 1) return '';
    if (index < count - 2) return ', ';
    return count > 2 ? ', and ' : ' and ';
  }
}
