import { Component, OnInit } from '@angular/core';
import {ApiService} from "../../../../services/api.service";
import {Base} from "../../../../models/base";
import {Inventory} from "../../../../models/inventory";
import {NotificationService} from "../../../../services/notification.service";
import {UserService} from "../../../../services/user.service";
import {User} from "../../../../models/user";
import {InventoryItem} from "../../../../models/inventory-item";
import {AbstractLocationModalComponent} from "../location-modal.component";
import {AnalyticsService} from "../../../../services/analytics.service";
import {ModalService} from "../../../../services/modal.service";

@Component({
    selector: 'app-base-modal',
    templateUrl: './base-modal.component.html',
    styleUrls: ['./base-modal.component.scss'],
    standalone: false
})
export class BaseModalComponent extends AbstractLocationModalComponent implements OnInit {
  inventory: Inventory | undefined
  inventoryView: 'inventory'|'storage' = 'inventory'
  createLocation: boolean = false

  async loadData() {
    this.loading = true;
    try {
      await Promise.all([this.loadBase(), this.loadInventory()]);
    } catch (error) {
      console.error(error); // The interceptor tells the player about lost connections and server errors
    } finally {
      this.loading = !this.locationObject || !this.inventory; // After a failed reload it shows what it has
    }
  }

  async loadBase(): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      const request = this.createLocation ? this.api.createBase() : this.api.getBase()
      request.subscribe({
        next : (data: Base) => {
          this.locationObject = data;
          if (this.createLocation) {
            this.createLocation = false; // Built. From here on it only has to be loaded
            this.userService.refresh()
            this.refreshMap();
          }
          resolve();
        },
        error: error => reject(error)
      });
    });
  }

  async loadInventory(): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      this.api.getInventory().subscribe({
        next: (data: Inventory) => {
          this.inventory = data;
          resolve();
        },
        error: error => reject(error)
      });
    });
  }

  moveItemToStorage(item: InventoryItem) {
    this.api.updateItem(item.id, { inventory_id: this.locationObject!.inventory.id }).subscribe({
      next: () => {
        void this.loadData();
        void this.notifications.presentToast(`Moved 1x ${item.name} to storage.`)
      }
    }).add(() => {
      // TODO: Prevent actions while transaction in progress?
    })
  }

  async pickUpItemFromStorage(item: InventoryItem) {
    this.api.updateItem(item.id, { inventory_id: this.inventory!.id }).subscribe({
      next: () => {
        void this.loadData();
        void this.notifications.presentToast(`Picked up 1x ${item.name} from storage.`)
      }
    }).add(() => {
      // TODO: Prevent actions while transaction in progress?
    })
  }
}
