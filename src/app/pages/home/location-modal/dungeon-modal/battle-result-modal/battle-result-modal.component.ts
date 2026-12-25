import { Component } from '@angular/core';
import {BattleResult} from "../../../../../models/battle-result";
import {formatList} from "../../../../../lib/util";
import {ModalService} from "../../../../../services/modal.service";
import {UserService} from "../../../../../services/user.service";

@Component({
  selector: 'app-battle-result-modal',
  templateUrl: './battle-result-modal.component.html',
  styleUrls: ['./battle-result-modal.component.scss'],
})
export class BattleResultModalComponent {
  modal!: HTMLIonModalElement
  monsterName!: string
  data!: BattleResult
  dismissParentModal!: any
  openInventory!: any
  respawning = false
  error = ''
  private entered = false

  constructor(private modalService: ModalService, private userService: UserService) { }

  get itemsLost(): string {
    return formatList([...this.data.inventoryChanges?.itemsLost ?? []]) // It changes the list it gets
  }

  // A tap while the dialog slides in was meant for what it covers
  ionViewDidEnter() {
    this.entered = true
  }

  // DeathService closes the dialog once the player is alive
  respawn() {
    if (!this.entered || this.respawning) return
    this.respawning = true
    this.error = ''
    this.userService.respawn().subscribe({
      next: () => this.respawning = false,
      error: (error) => {
        console.error('Respawn failed', error)
        this.respawning = false
        this.error = 'That didn\'t work. Try again.'
        if (error.status === 409) this.userService.refresh() // In a battle, so not dead: this closes the dialog
      },
    })
  }

  async returnToMap() {
    await this.modalService.dismissAll();
  }

  async viewInventory() {
    await this.modalService.dismissAll();
    return this.openInventory()
  }
}
