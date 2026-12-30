import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular/lazy';
import { FormsModule } from '@angular/forms';
import { HomePage } from './home.page';

import { HomePageRoutingModule } from './home-routing.module';
import { MonsterSpawnModalComponent } from "./location-modal/monster-spawn-modal/monster-spawn-modal.component";
import {CharacterModalComponent} from "./character-modal/character-modal.component";
import {NpcModalComponent} from "./location-modal/npc-modal/npc-modal.component";
import {ModalHeaderComponent} from "../../components/modal-header/modal-header.component";
import {BaseModalComponent} from "./location-modal/base-modal/base-modal.component";
import {ConstructionModalComponent} from "./construction-modal/construction-modal.component";
import {MapMarkerComponent} from "../../components/map-marker/map-marker.component";
import {CountdownPipe} from "../../countdown.pipe";
import {RunestoneModalComponent} from "./location-modal/runestone-modal/runestone-modal.component";
import {HpBarComponent} from "../../components/hp-bar/hp-bar.component";
import {ButtonModule} from "../../components/button/button.module";
import {ModalsModule} from "../../components/modals/modals.module";
import {ItemListModule} from "../../components/item-list/item-list.module";
import {LeyLineModalComponent} from "./location-modal/ley-line-modal/ley-line-modal.component";
import {JournalModalComponent} from "./journal-modal/journal-modal.component";
import {EventsToolbarComponent} from "../../components/events-toolbar/events-toolbar.component";
import {EventModalComponent} from "./event-modal/event-modal.component";
import {RenewableModalComponent} from "./location-modal/renewable-modal/renewable-modal.component";
import {DirectivesModule} from "../../directives/directives.module";
import {BattleSiteModalComponent} from "./location-modal/battle-site-modal/battle-site-modal.component";
import {BattleStripComponent} from "./battle-strip/battle-strip.component";

@NgModule({
    imports: [
        CommonModule,
        FormsModule,
        IonicModule,
        HomePageRoutingModule,
        DirectivesModule,
        ItemListModule,
        ButtonModule,
        ModalsModule,
    ],
    exports: [
        ModalHeaderComponent
    ],
    declarations: [
        HomePage,
        NpcModalComponent,
        MonsterSpawnModalComponent,
        RunestoneModalComponent,
        CharacterModalComponent,
        ModalHeaderComponent,
        BaseModalComponent,
        LeyLineModalComponent,
        ConstructionModalComponent,
        JournalModalComponent,
        MapMarkerComponent,
        CountdownPipe,
        HpBarComponent,
        EventsToolbarComponent,
        EventModalComponent,
        RenewableModalComponent,
        BattleSiteModalComponent,
        BattleStripComponent,
    ]
})
export class HomePageModule {}
