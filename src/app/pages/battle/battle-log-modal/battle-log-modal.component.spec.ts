import {CUSTOM_ELEMENTS_SCHEMA} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {IonicModule} from '@ionic/angular/lazy';
import {ModalsModule} from '../../../components/modals/modals.module';
import {ModalService} from '../../../services/modal.service';
import {BattleLogModalComponent} from './battle-log-modal.component';

describe('BattleLogModalComponent', () => {
  let modalService: jasmine.SpyObj<ModalService>;

  function show() {
    modalService = jasmine.createSpyObj('ModalService', ['dismiss']);
    TestBed.configureTestingModule({
      imports: [IonicModule, ModalsModule],
      declarations: [BattleLogModalComponent],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
      providers: [{provide: ModalService, useValue: modalService}],
    });
    const fixture = TestBed.createComponent(BattleLogModalComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('closes with the X', () => {
    const element: HTMLElement = show().nativeElement;
    expect(element.querySelector('app-full-screen-modal ion-title')!.textContent).toBe('Battle log');
    element.querySelector<HTMLElement>('app-close-button ion-button')!.click();
    expect(modalService.dismiss).toHaveBeenCalledTimes(1);
  });

  it('opens at the newest turn, at the bottom', () => {
    const modal = show().componentInstance;
    const scroll = spyOn(modal.content, 'scrollToBottom');
    modal.ionViewWillEnter();
    expect(scroll).toHaveBeenCalledTimes(1);
  });
});
