import {NgModule} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular/lazy';

import { MainMenuRoutingModule } from './main-menu-routing.module';

import { MainMenuPage } from './main-menu-page.component';
import { ObfuscateEmailPipe } from '../../obfuscate-email.pipe';
import {ButtonModule} from "../../components/button/button.module";

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    ButtonModule,
    MainMenuRoutingModule
  ],
  declarations: [MainMenuPage, ObfuscateEmailPipe]
})
export class MainMenuPageModule {
}
