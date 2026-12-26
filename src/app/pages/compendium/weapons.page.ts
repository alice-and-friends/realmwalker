import {Component, OnInit} from '@angular/core';
import {ApiService} from "../../services/api.service";
import {Item} from "../../models/item";

@Component({
  selector: 'app-items',
  templateUrl: './weapons.page.html',
  styleUrls: ['./compendium.scss'],
  standalone: false,
})
export class WeaponsPage implements OnInit {
  private items: Item[] = [];
  lines: string[] = []

  constructor(public api: ApiService) {}

  ngOnInit() {
    this.api.getCompendium('items', {type: 'weapon'}).subscribe((items: Item[]) => {
      this.items = items;
    })
  }

  getItems() {
    return this.items.sort((a: Item, b: Item) => {
      if (a.attack !== b.attack) {
        return a.attack - b.attack;
      }
      return a.defense - b.defense;
    });
  }
}
