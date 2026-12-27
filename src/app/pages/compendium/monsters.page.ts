import { Component, OnInit } from '@angular/core';
import {ApiService} from "../../services/api.service";
import {Monster} from "../../models/monster";
import {ModalService} from "../../services/modal.service";
import {MonsterModalComponent} from "./monster-modal.component";

@Component({
    selector: 'app-monsters',
    templateUrl: './monsters.page.html',
    styleUrls: ['./compendium.scss'],
    standalone: false
})
export class MonstersPage implements OnInit {
  monsters: any = [];
  levels: number[] = Array.from({ length: 100 }, (_, i) => i + 1);
  classifications: Set<string> = new Set()
  constructor(public api: ApiService, private modalService: ModalService) {}

  ngOnInit() {
    this.api.getCompendium('monsters').subscribe((monsters) => {
      this.monsters = monsters;
      this.classifications = new Set(this.monsters.map((monster: Monster) => monster.classification).sort());
    })
  }

  async open(monster: Monster) {
    const modal = await this.modalService.new({
      component: MonsterModalComponent,
      cssClass: 'fullscreen-modal',
      componentProps: {monster},
    });
    await modal.present();
  }

  getMonsters(level: number, classification: string): Monster[] {
    return this.monsters.filter((monster: Monster) =>
      monster.level === level && monster.classification === classification
    );
  }
}
