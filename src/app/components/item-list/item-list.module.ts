import {NgModule} from '@angular/core';
import {CommonModule} from '@angular/common';
import {IonicModule} from '@ionic/angular/lazy';
import {ItemIconComponent} from "../item-icon/item-icon.component";
import {ItemListComponent} from "./item-list.component";

@NgModule({
  imports: [CommonModule, IonicModule],
  declarations: [ItemIconComponent, ItemListComponent],
  exports: [ItemIconComponent, ItemListComponent],
})
export class ItemListModule {}
