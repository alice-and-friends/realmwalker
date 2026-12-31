import {ChangeDetectionStrategy, Component, Input} from '@angular/core';
import {isWeapon, Item} from "../../models/item";

// Items the player finds, one per row, after the gold that came with them
@Component({
  selector: 'app-item-list',
  templateUrl: './item-list.component.html',
  styleUrls: ['./item-list.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
export class ItemListComponent {
  @Input({required: true}) items!: Item[];
  @Input() gold = 0;

  isWeapon = isWeapon;

  // "creature product"
  typeName({type}: Item): string {
    return type?.replace(/_/g, ' ');
  }
}
