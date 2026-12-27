import {ChangeDetectionStrategy, Component, EventEmitter, Input, Output} from '@angular/core';
import {InventoryItem} from "../../models/inventory-item";
import {compareWithWorn, Difference, typeName} from "../../models/equipment";

// Everything there is to know about one of the player's items
@Component({
  selector: 'app-item-sheet',
  templateUrl: './item-sheet.component.html',
  styleUrls: ['./item-sheet.component.scss'],
  changeDetection: ChangeDetectionStrategy.Default,
  standalone: false,
})
export class ItemSheetComponent {
  @Input({required: true}) item!: InventoryItem;
  @Input() worn: InventoryItem[] = []; // What the player wears now, to compare with
  @Output() toggle = new EventEmitter<InventoryItem>();

  typeName = typeName;

  get comparison() {
    return compareWithWorn(this.item, this.worn);
  }

  signed({by}: Difference): string {
    return by > 0 ? `+${by}` : `−${-by}`;
  }
}
