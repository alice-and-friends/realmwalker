import {ChangeDetectionStrategy, Component, EventEmitter, Input, OnChanges, Output} from '@angular/core';
import {InventoryItem} from "../../models/inventory-item";
import {compareWithWorn, Comparison, Difference, typeName} from "../../models/equipment";

// Everything there is to know about one of the player's items
@Component({
  selector: 'app-item-sheet',
  templateUrl: './item-sheet.component.html',
  styleUrls: ['./item-sheet.component.scss'],
  changeDetection: ChangeDetectionStrategy.Default,
  standalone: false,
})
export class ItemSheetComponent implements OnChanges {
  @Input({required: true}) item!: InventoryItem;
  @Input() worn: InventoryItem[] = []; // What the player wears now, to compare with
  @Input() otherStacks: InventoryItem[] = []; // Of the same thing, to combine with
  @Input() busy = false; // A change is on its way
  pressed?: InventoryItem | 'split'; // Whose button says so
  @Output() toggleEquipped = new EventEmitter<InventoryItem>();
  @Output() split = new EventEmitter<InventoryItem>();
  @Output() combine = new EventEmitter<InventoryItem>(); // With the chosen stack

  typeName = typeName;

  comparison: Comparison | undefined;

  ngOnChanges() {
    this.comparison = compareWithWorn(this.item, this.worn);
  }

  byStat(_: number, {stat}: Difference): string {
    return stat;
  }

  byId(_: number, {id}: InventoryItem): string {
    return id;
  }

  signed({by}: Difference): string {
    return by > 0 ? `+${by}` : `−${-by}`;
  }
}
