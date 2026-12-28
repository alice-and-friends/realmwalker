import {CommonModule} from '@angular/common';
import {NgModule} from '@angular/core';
import {IonicModule} from '@ionic/angular/lazy';
import {ButtonModule} from '../button/button.module';
import {CloseButtonComponent} from './close-button.component';
import {FullScreenModalComponent} from './full-screen-modal.component';
import {SheetComponent} from './sheet.component';

@NgModule({
  imports: [CommonModule, IonicModule, ButtonModule],
  declarations: [CloseButtonComponent, SheetComponent, FullScreenModalComponent],
  exports: [CloseButtonComponent, SheetComponent, FullScreenModalComponent],
})
export class ModalsModule {}
