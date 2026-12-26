import {NgModule} from '@angular/core';
import {CommonModule} from '@angular/common';
import {TypedTextComponent} from "./typed-text.component";

@NgModule({
  imports: [CommonModule],
  declarations: [TypedTextComponent],
  exports: [TypedTextComponent],
})
export class TypedTextModule {}
