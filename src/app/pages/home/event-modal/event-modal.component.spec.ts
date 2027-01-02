import {TestBed} from '@angular/core/testing';
import {IonicModule} from '@ionic/angular/lazy';
import {ButtonModule} from '../../../components/button/button.module';
import {ModalsModule} from '../../../components/modals/modals.module';
import {ModalService} from '../../../services/modal.service';
import {EventModalComponent} from './event-modal.component';

describe('EventModalComponent', () => {
  let modals: jasmine.SpyObj<ModalService>;

  function show() {
    modals = jasmine.createSpyObj<ModalService>('ModalService', ['dismiss']);
    TestBed.configureTestingModule({
      imports: [IonicModule, ButtonModule, ModalsModule], // Not forRoot: it makes the tags real elements in every later test
      declarations: [EventModalComponent],
      providers: [{provide: ModalService, useValue: modals}],
    });
    const fixture = TestBed.createComponent(EventModalComponent);
    fixture.componentInstance.event = {name: 'Night time', description: 'It is dark.', icon: '', slug: 'night'} as any;
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('closes with the X', () => {
    (show().querySelector('app-close-button ion-button') as HTMLElement).click();
    expect(modals.dismiss).toHaveBeenCalledTimes(1);
  });

  it('keeps its Close button', () => {
    const close = [...show().querySelectorAll('ion-button')].find(button => button.textContent!.trim() === 'Close') as HTMLElement;
    close.click();
    expect(modals.dismiss).toHaveBeenCalledTimes(1);
  });
});
