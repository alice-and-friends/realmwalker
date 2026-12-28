import {Component, Input, OnInit} from '@angular/core';
import {Item} from "../../models/item";
import {Monster} from "../../models/monster";
import {ModalService} from "../../services/modal.service";

// Everything about one monster. The compendium is for developers, so nothing is hidden.
@Component({
  selector: 'app-monster-modal',
  templateUrl: './monster-modal.component.html',
  styleUrls: ['./monster-modal.component.scss'],
  standalone: false,
})
export class MonsterModalComponent implements OnInit {
  @Input({required: true}) monster!: Monster;
  loot: Item[] = [];
  protections: {title: string, damageTypes: string[]}[] = [];

  constructor(private modalService: ModalService) {}

  ngOnInit() {
    this.loot = (this.monster.items ?? []).map((item: any) => new Item(item));
    this.protections = [
      {title: 'Immunities', damageTypes: this.monster.immunities},
      {title: 'Resistances', damageTypes: this.monster.resistances},
    ].filter(({damageTypes}) => damageTypes.length);
  }

  get damage(): string {
    const {minDamage, maxDamage} = this.monster;
    return minDamage === maxDamage ? `${minDamage}` : `${minDamage}-${maxDamage}`;
  }

  // "#7 · spawns automatically, night only · no gold"
  get spawning(): string {
    const {id, autoSpawn, spawnTime, dropsGold} = this.monster;
    const spawns = autoSpawn ? `spawns automatically, ${spawnTime ? `${spawnTime} only` : 'any time'}` : "doesn't spawn automatically";
    return [`#${id}`, spawns, dropsGold ? 'drops gold' : 'no gold'].join(' · ');
  }

  // Bleeding is the only one that has its icon as a condition
  damageTypeIcon(type: string): string {
    return `/assets/icon/${type === 'bleeding' ? 'condition' : 'damage-type'}/${type}.svg`;
  }

  close() {
    void this.modalService.dismiss();
  }
}
