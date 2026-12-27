import { Component, OnInit } from '@angular/core';
import {AlertController, IonicSafeString} from "@ionic/angular/lazy";
import {ApiService} from "../../../services/api.service";
import {InventoryItem} from "../../../models/inventory-item";
import {UserService} from "../../../services/user.service";
import {User} from "../../../models/user";
import {Inventory} from "../../../models/inventory";
import {ModalService} from "../../../services/modal.service";

@Component({
    selector: 'app-character-modal',
    templateUrl: './character-modal.component.html',
    styleUrls: ['./character-modal.component.scss'],
    standalone: false
})
export class CharacterModalComponent  implements OnInit {
  inventoryItems: InventoryItem[] | undefined
  gold: number | undefined
  dismissCallback: any

  constructor(
    private modalService: ModalService,
    private alertController:AlertController,
    private api: ApiService,
    public userService: UserService
  ) {}

  // Read live: a refresh replaces the object
  get user(): User | undefined {
    return this.userService.activeUser
  }

  ngOnInit() {
    this.userService.refresh({joinInFlight: true})
    this.api.getInventory().subscribe((data: any) => {
      this.setInventory(data)
    })
  }

  // "creature product"
  typeName({type}: InventoryItem): string | undefined {
    return type?.replace(/_/g, ' ')
  }

  setInventory(inventory: Inventory) {
    this.gold = inventory.gold
    this.inventoryItems = inventory.items
  }

  toggleEquipped(item: InventoryItem) {
    const desiredState = !item.equipped
    item.equipped = desiredState; // Optimistic update
    this.api.setEquipped(item.id, desiredState).subscribe(
      async (response: any) => {
        if (desiredState && !response.equipped && response.unequipItems.length) {
          await this.confirmEquipmentChange(
            response.unequipItems.map((a:any) => a['name']),
            () => {
              this.api.setEquipped(item.id, desiredState, true).subscribe(
                async (response: any) => {
                  this.setInventory(response.inventory)
                },
                error => {
                  item.equipped = !desiredState; // Undo optimistic change
                  console.error(error)
                },
              );
            },
            () => {
              item.equipped = !desiredState; // Undo optimistic change
            }
          )
        }
      },
      error => {
        item.equipped = !desiredState; // Undo optimistic change
        console.error(error)
      },
    );
  }

  async confirmEquipmentChange(itemsToBeUnequipped: string[], callback: any, cancelCallback: any) {
    let message = '<p>These items will be unequipped:</p>'
    for (let item of itemsToBeUnequipped) {
      message += `• ${item}<br>`
    }
    const alert = await this.alertController.create({
      header: 'Are you sure?',
      message: new IonicSafeString(message),
      buttons: [
        {
          text: 'Cancel',
          role: 'cancel',
          handler: (blah) => {
            cancelCallback()
            return false;
          }
        }, {
          text: 'Okay',
          handler: () => {
            callback();
            return true;
          }
        }
      ]
    });

    await alert.present();
  }

  cancel() {
    this.modalService.dismiss().then((r: any) => {
      if (this.dismissCallback) this.dismissCallback()
    });
  }
}
