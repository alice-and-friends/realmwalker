import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular/lazy';

import { CompendiumRoutingModule } from './compendium-routing.module';

import { MonstersPage } from './monsters.page';
import { MonsterModalComponent } from './monster-modal.component';
import { ItemsPage } from './items.page';
import { LootPage } from './loot.page';
import {EquipmentPage} from "./equipment.page";
import {PortraitPage} from "./portrait.page";
import {HomePageModule} from "../home/home.module";
import {ItemListModule} from "../../components/item-list/item-list.module";
import {ModalsModule} from "../../components/modals/modals.module";
import {TypedTextModule} from "../../components/typed-text/typed-text.module";
import {WeaponsPage} from "./weapons.page";

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    CompendiumRoutingModule,
    HomePageModule,
    ItemListModule,
    ModalsModule,
    TypedTextModule,
  ],
  declarations: [MonstersPage, MonsterModalComponent, ItemsPage, LootPage, EquipmentPage, WeaponsPage, PortraitPage]
})
export class CompendiumModule {}
