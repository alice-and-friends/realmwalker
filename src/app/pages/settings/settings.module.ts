import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular/lazy';

import { SettingsPageRoutingModule } from './settings-routing.module';

import { SettingsPage } from './settings.page';
import {ButtonModule} from "../../components/button/button.module";
import {DirectivesModule} from "../../directives/directives.module";
import {RouterLinkWithHref} from "@angular/router";

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    SettingsPageRoutingModule,
    DirectivesModule,
    ButtonModule,
    RouterLinkWithHref,
  ],
  declarations: [SettingsPage]
})
export class SettingsPageModule {}
