import {NgModule} from '@angular/core';
import {CommonModule} from '@angular/common';
import {IonicModule} from '@ionic/angular/lazy';
import {ButtonModule} from "../button/button.module";
import {ItemIconComponent} from "../item-icon/item-icon.component";
import {ItemListComponent} from "./item-list.component";
import {ItemSheetComponent} from "../item-sheet/item-sheet.component";
import {SplitStackComponent} from "../split-stack/split-stack.component";
import {ModalsModule} from "../modals/modals.module";

@NgModule({
  imports: [CommonModule, IonicModule, ButtonModule, ModalsModule],
  declarations: [ItemIconComponent, ItemListComponent, ItemSheetComponent, SplitStackComponent],
  exports: [ItemIconComponent, ItemListComponent, ItemSheetComponent, SplitStackComponent],
})
export class ItemListModule {}
