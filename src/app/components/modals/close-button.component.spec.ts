import {Component} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {ModalsModule} from './modals.module';

@Component({template: '<app-close-button (click)="presses = presses + 1"></app-close-button>', standalone: false})
class HostComponent {
  presses = 0;
}

describe('CloseButtonComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  const button = (): HTMLElement => fixture.nativeElement.querySelector('ion-button');

  beforeEach(() => {
    TestBed.configureTestingModule({imports: [ModalsModule], declarations: [HostComponent]});
    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
  });

  it('is an X that screen readers call Close', () => {
    expect(button().getAttribute('aria-label')).toBe('Close');
    const icon = button().querySelector('ion-icon')!;
    expect((icon as any).name).toBe('close');
    expect(icon.getAttribute('aria-hidden')).toBe('true');
    expect(fixture.nativeElement.textContent.trim()).toBe('');
  });

  it('passes on one press', () => {
    button().click();
    expect(fixture.componentInstance.presses).toBe(1);
  });
});
