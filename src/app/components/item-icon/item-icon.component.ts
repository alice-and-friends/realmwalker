import {Component, Input, OnInit} from '@angular/core';
import {InventoryItem} from "../../models/inventory-item";
import {Item} from "../../models/item";
import {UserService} from "../../services/user.service";

@Component({
    selector: 'app-item-icon',
    templateUrl: './item-icon.component.html',
    styleUrls: ['./item-icon.component.scss'],
    standalone: false
})
export class ItemIconComponent  implements OnInit {
  cssClass: string = 'rw-list-item-icon'
  @Input() item!: Item | InventoryItem
  @Input() count?: number // Shown whatever it is. Otherwise a stack's quantity, from two up

  constructor(private userService: UserService) {}

  get badge(): number | undefined {
    if (this.count !== undefined) return this.count
    const {quantity} = this.item as InventoryItem
    return quantity > 1 ? quantity : undefined
  }

  ngOnInit() {
    const frames = this.userService.activeUser?.preferences.itemFrames
    if (frames === 'Plain' || frames === 'Rarity') this.cssClass += ' item-frame'
    if (frames === 'Rarity') this.cssClass += ` frame-color-${this.item.rarity}`
  }
}
