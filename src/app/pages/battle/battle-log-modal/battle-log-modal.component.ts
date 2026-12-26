import {Component, Input, ViewChild} from '@angular/core';
import {IonContent} from "@ionic/angular/lazy";
import {BattleLogTurn} from "../../../models/battle";
import {ModalService} from "../../../services/modal.service";

@Component({
  selector: 'app-battle-log-modal',
  templateUrl: './battle-log-modal.component.html',
  styleUrls: ['./battle-log-modal.component.scss'],
  standalone: false,
})
export class BattleLogModalComponent {
  @Input() log: BattleLogTurn[] = [];
  @ViewChild(IonContent) content!: IonContent;

  constructor(private modalService: ModalService) {}

  // The newest turn is at the bottom
  ionViewWillEnter() {
    void this.content.scrollToBottom();
  }

  close() {
    void this.modalService.dismiss();
  }
}
