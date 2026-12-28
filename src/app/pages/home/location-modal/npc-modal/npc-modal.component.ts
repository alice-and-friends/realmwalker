import { Component, OnInit } from '@angular/core';
import {Npc} from "../../../../models/npc";
import {Inventory} from "../../../../models/inventory";
import {TradeOffer} from "../../../../models/trade-offer";
import {AbstractLocationModalComponent} from "../location-modal.component";
import {SoundAsset} from "../../../../services/sound.service";
import {catchError, tap, throwError} from "rxjs";
import {isPlayerDead} from "../../../../services/http-context";
import {changeFailedMessage} from "../../../../lib/refusal";
import {InventoryItem} from "../../../../models/inventory-item";

// One thing the player can sell here: a stack of its own, or all the copies of something that doesn't stack
export interface SellRow {
  offer: TradeOffer
  stack?: InventoryItem
  held: number
  amount: number // Picked to sell
}

@Component({
    selector: 'app-npc-modal',
    templateUrl: './npc-modal.component.html',
    styleUrls: ['./npc-modal.component.scss'],
    standalone: false
})
export class NpcModalComponent extends AbstractLocationModalComponent implements OnInit {
  sellRows: SellRow[] = [] // What the npc buys, of what the player has
  trading = false // A purchase or sale is on its way
  tradingMode: 'sell'|'buy' = 'buy'
  inventory: Inventory | undefined
  override title: string = 'NPC'

  async loadData() {
    this.loading = true;
    await Promise.all([this.loadNpc(), this.loadInventory()]);
    this.setOfferInventoryCount();
    this.loading = false;
  }

  setOfferInventoryCount(sold?: SellRow) {
    // What was picked on the other rows stays picked
    const picked = new Map(this.sellRows.map(row => [this.byStack(0, row), row.amount]))
    if (sold) picked.delete(this.byStack(0, sold))
    const held = (name: string) => this.inventory!.items.filter(item => item.name === name)
    const count = (items: InventoryItem[]) => items.reduce((sum, item) => sum + item.quantity, 0)

    this.sellRows = this.locationObject.buyOffers.flatMap((offer: any): SellRow[] => {
      const items = held(offer.name)
      if (!items.length) return []
      if (!items[0].stackable) return [{offer, held: count(items), amount: 1}]
      return items.map(stack => ({offer, stack, held: stack.quantity, amount: 1}))
    }).map((row: SellRow) => ({...row, amount: Math.min(picked.get(this.byStack(0, row)) ?? 1, row.held)}))
    this.locationObject.sellOffers.forEach((offer: any) => {
      offer._userHas = count(held(offer.name))
    })
  }

  step(row: SellRow, by: number) {
    row.amount = Math.min(Math.max(row.amount + by, 1), row.held)
  }

  byStack(_: number, {offer, stack}: SellRow) {
    return `${offer.id}-${stack?.id}`
  }

  async loadNpc(): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      this.api.getNpc(this.locationId).subscribe({
        next: (data: Npc) => {
          this.locationObject = data;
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

  buyOne(tradeOffer: TradeOffer) {
    if (this.trading) return
    this.trading = true
    this.api.buyItem({ npcId: this.locationObject.id, tradeOfferId: tradeOffer.id}).subscribe((data: any) => {
      this.inventory = data.inventory;
      this.setOfferInventoryCount()
      void this.notifications.presentToast(`Bought 1x ${tradeOffer.name} for ${tradeOffer.sellOffer} gold.`)
    }).add(() => this.trading = false)
  }

  sell(row: SellRow) {
    const {offer, stack, amount} = row
    if (this.trading) return
    this.trading = true
    this.api.sellItem({npcId: this.locationObject.id, tradeOfferId: offer.id, quantity: amount, inventoryItemId: stack?.id})
      .pipe(
        tap((data: any) => {
          this.inventory = data.inventory;
          this.setOfferInventoryCount(row)
          void this.notifications.presentToast(`Sold ${amount}x ${offer.name} for ${amount * offer.buyOffer!} gold.`)
        }),
        catchError(error => this.reloadRefused(error)),
      )
      .subscribe({error: error => console.error(error)})
      .add(() => this.trading = false)
  }

  // Refused, what this screen offered wasn't what the player has
  private reloadRefused(refusal: unknown) {
    if (isPlayerDead(refusal)) return throwError(() => refusal) // The death screen takes over
    console.error(refusal)
    return this.api.getInventory().pipe(tap({
      next: inventory => {
        this.inventory = inventory
        this.sellRows = [] // Nothing stays picked
        this.setOfferInventoryCount()
        void this.notifications.presentToast(changeFailedMessage(refusal))
      },
      error: () => void this.notifications.presentToast("That didn't work, and your bag could not be reloaded."),
    }))
  }

    protected readonly SoundAsset = SoundAsset;
}
