import {TestBed} from '@angular/core/testing';
import {CommonModule} from '@angular/common';
import {IonicModule} from '@ionic/angular/lazy';
import {of} from 'rxjs';
import {Monster} from "../../models/monster";
import {ApiService} from "../../services/api.service";
import {ModalService} from "../../services/modal.service";
import {MonsterModalComponent} from "./monster-modal.component";
import {MonstersPage} from "./monsters.page";

describe('MonstersPage', () => {
  it('opens the monster that is tapped', async () => {
    const monsters = ['Snake', 'Cobra'].map((name, id) => new Monster({id, name, level: 5, classification: 'beast'}));
    const modal = {present: jasmine.createSpy('present')};
    const modalService = {new: jasmine.createSpy('new').and.resolveTo(modal)};
    TestBed.configureTestingModule({
      imports: [CommonModule, IonicModule],
      declarations: [MonstersPage],
      providers: [{provide: ApiService, useValue: {getCompendium: () => of(monsters)}}, {provide: ModalService, useValue: modalService}],
    });
    const fixture = TestBed.createComponent(MonstersPage);
    fixture.detectChanges();
    fixture.nativeElement.querySelector('button[title="Cobra"]').click();
    await fixture.whenStable();
    expect(modalService.new).toHaveBeenCalledOnceWith(jasmine.objectContaining({component: MonsterModalComponent, componentProps: {monster: monsters[1]}}));
    expect(modal.present).toHaveBeenCalledTimes(1);
  });
});
