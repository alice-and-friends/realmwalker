import {CUSTOM_ELEMENTS_SCHEMA} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {Subject} from 'rxjs';
import {ButtonModule} from '../../../components/button/button.module';
import {Journal} from '../../../models/journal';
import {ApiService} from '../../../services/api.service';
import {ModalService} from '../../../services/modal.service';
import {JournalModalComponent} from './journal-modal.component';

describe('JournalModalComponent', () => {
  let fixture: ComponentFixture<JournalModalComponent>;
  let answer: Subject<Journal>;
  let modalService: jasmine.SpyObj<ModalService>;

  beforeEach(() => {
    answer = new Subject();
    modalService = jasmine.createSpyObj('ModalService', ['dismiss']);
    TestBed.configureTestingModule({
      imports: [ButtonModule],
      declarations: [JournalModalComponent],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
      providers: [
        {provide: ApiService, useValue: {getJournal: () => answer}},
        {provide: ModalService, useValue: modalService},
      ],
    });
    fixture = TestBed.createComponent(JournalModalComponent);
    fixture.detectChanges();
  });

  it('lists the discovered runestones once they arrive', () => {
    expect(fixture.nativeElement.querySelector('ion-content')).toBeNull();

    answer.next(new Journal({runestones: {
      discoveredCount: 1,
      undiscoveredCount: 4,
      discoveredRunestones: [{name: 'Old stone', text: 'Beware'}],
    }}));
    fixture.detectChanges();

    const text = fixture.nativeElement.querySelector('ion-content').textContent;
    expect(text).toContain('You have discovered 1/5 runestones.');
    expect(text).toContain('Old stone');
    expect(text).toContain('Beware');
  });

  it('closes', () => {
    fixture.nativeElement.querySelector('app-button.icon').dispatchEvent(new Event('click'));
    expect(modalService.dismiss).toHaveBeenCalledTimes(1);
  });
});
