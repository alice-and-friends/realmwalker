import {ChangeDetectionStrategy, Component, EventEmitter, Input, OnInit, Output} from '@angular/core';
import {InventoryItem} from "../../models/inventory-item";

// Asks how many to move from a stack into a new one
@Component({
  selector: 'app-split-stack',
  templateUrl: './split-stack.component.html',
  styleUrls: ['./split-stack.component.scss'],
  changeDetection: ChangeDetectionStrategy.Default,
  standalone: false,
})
export class SplitStackComponent implements OnInit {
  @Input({required: true}) item!: InventoryItem;
  @Output() split = new EventEmitter<number>(); // How many the new stack gets
  @Output() cancelSplit = new EventEmitter<void>();

  amount = 1;

  ngOnInit() {
    this.amount = Math.max(1, Math.floor(this.item.quantity / 2));
  }
}
