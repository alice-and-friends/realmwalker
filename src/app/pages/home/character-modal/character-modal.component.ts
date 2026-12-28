import { Component, OnInit } from '@angular/core';
import {AlertController, IonicSafeString} from "@ionic/angular/lazy";
import {ApiService} from "../../../services/api.service";
import {InventoryItem} from "../../../models/inventory-item";
import {UserService} from "../../../services/user.service";
import {User} from "../../../models/user";
import {Inventory} from "../../../models/inventory";
import {ModalService} from "../../../services/modal.service";
import {NotificationService} from "../../../services/notification.service";
import {groupItems, statLine, wornTotals} from "../../../models/equipment";
import {catchError, map, Observable, tap, throwError} from "rxjs";
import {isPlayerDead} from "../../../services/http-context";
import {changeFailedMessage} from "../../../lib/refusal";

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
    public userService: UserService,
    private notifications: NotificationService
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

  statLine = statLine
  // Kept rather than worked out on each check: new lists there make Ionic
  // schedule another check, and the page freezes
  groups = groupItems([])
  totals = wornTotals([])
  bagTypes: string[] = []
  shownBag: InventoryItem[] = []
  private chosenType = '' // Or all types
  private inspectedId: string | undefined

  get filter(): string {
    return this.chosenType
  }

  set filter(type: string) {
    this.chosenType = type
    this.regroup()
  }

  private regroup() {
    const items = this.inventoryItems ?? []
    this.groups = groupItems(items)
    this.totals = wornTotals(items)
    const {bag} = this.groups
    this.bagTypes = [...new Set(bag.map(item => item.type))].sort()
    if (!this.bagTypes.includes(this.chosenType)) this.chosenType = ''
    this.shownBag = this.chosenType ? bag.filter(item => item.type === this.chosenType) : bag
  }

  // By id: an answer from the server replaces the items
  get inspected(): InventoryItem | undefined {
    return this.inventoryItems?.find(item => item.id === this.inspectedId)
  }

  inspect(item: InventoryItem | undefined) {
    this.inspectedId = item?.id
    this.findStacks()
  }

  otherStacks: InventoryItem[] = [] // Of what is inspected. Kept, like the groups
  splitting: InventoryItem | undefined

  private findStacks() {
    const chosen = this.inspected
    this.otherStacks = chosen?.stackable && !chosen.equipped
      ? this.inventoryItems!.filter(item => item.itemId === chosen.itemId && item.id !== chosen.id && !item.equipped)
      : []
  }

  askSplit(item: InventoryItem) {
    if (this.changing) return // The stack may be about to change
    this.splitting = item
    this.inspect(undefined)
  }

  split(amount: number) {
    const {id} = this.splitting!
    this.changeInventory(() => this.reloadIfRefused(this.api.splitStack(id, amount)))
    this.splitting = undefined
  }

  combine(other: InventoryItem) {
    const {id} = this.inspected!
    this.changeInventory(() => this.reloadIfRefused(this.api.combineStacks(id, other.id)))
  }

  changing = false // The inventory, on the server

  // One at a time: each answer is the whole inventory, and a late older one would undo a newer
  private changeInventory(change: () => Observable<Inventory>) {
    if (this.changing) return
    this.changing = true
    change().subscribe({
      next: inventory => this.setInventory(inventory),
      error: error => console.error(error),
    }).add(() => this.changing = false)
  }

  // Refused, the stacks weren't what this screen showed: what they are now takes the place of the answer
  private reloadIfRefused(change: Observable<Inventory>): Observable<Inventory> {
    return change.pipe(catchError(error => {
      if (isPlayerDead(error)) return throwError(() => error) // The death screen takes over
      console.error(error)
      return this.api.getInventory().pipe(tap({
        next: () => this.notifications.presentToast(changeFailedMessage(error)),
        error: () => this.notifications.presentToast("That didn't work, and your bag could not be reloaded."),
      }))
    }))
  }

  typeLabel(type: string): string {
    return type.replace(/_/g, ' ')
  }

  trackById(_: number, item: InventoryItem) {
    return item.id
  }

  setInventory(inventory: Inventory) {
    this.gold = inventory.gold
    this.inventoryItems = inventory.items
    this.regroup()
    this.findStacks()
  }

  // Nothing moves until the server has made the change: equipping may first ask what comes off
  toggleEquipped(item: InventoryItem) {
    if (this.changing) return
    this.changing = true
    const desiredState = !item.equipped
    this.api.setEquipped(item.id, desiredState).subscribe(
      async (response: any) => {
        if (desiredState && !response.equipped && response.unequipItems.length) {
          await this.confirmEquipmentChange(
            response.unequipItems.map((a:any) => a['name']),
            () => this.changeInventory(() => this.api.setEquipped(item.id, desiredState, true).pipe(map((forced: any) => forced.inventory))),
            () => {}
          )
        } else {
          this.setInventory(response.inventory)
        }
      },
      error => console.error(error),
    ).add(() => this.changing = false);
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
    void this.modalService.dismiss().then((r: any) => {
      if (this.dismissCallback) this.dismissCallback()
    });
  }
}
