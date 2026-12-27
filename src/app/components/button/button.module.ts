import {NgModule} from '@angular/core';
import {CommonModule} from '@angular/common';
import {IonicModule} from '@ionic/angular/lazy';
import {ButtonComponent} from './button.component';

@NgModule({
  imports: [CommonModule, IonicModule],
  declarations: [ButtonComponent],
  exports: [ButtonComponent],
})
export class ButtonModule {}
