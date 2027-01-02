import {Component} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {IonicModule, ModalController} from '@ionic/angular/lazy';
import {FLOATING_OPTIONS, FloatingPosition} from './floating-modal.component';
import {ButtonModule} from '../button/button.module';
import {ModalsModule} from './modals.module';

@Component({
  selector: 'app-floating-host',
  template: `<app-floating-modal heading="Night of the wolves" above="Event" (closed)="closed = closed + 1">
    <p [style.height.px]="tall">More beasts roam the realm tonight.</p><app-button>Close</app-button>
  </app-floating-modal>`,
  standalone: false,
})
class FloatingHostComponent {
  closed = 0;
  tall = 40;
}

describe('FloatingModalComponent', () => {
  beforeEach(() => TestBed.configureTestingModule({imports: [IonicModule.forRoot({animated: false}), ModalsModule, ButtonModule], declarations: [FloatingHostComponent]}));

  it('has the shared X, a line above the heading, the heading and the content', () => {
    const fixture = TestBed.createComponent(FloatingHostComponent);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    expect(element.querySelectorAll('app-close-button').length).toBe(1);
    expect(element.querySelector('small')!.textContent).toBe('Event');
    expect(element.querySelector('h1')!.textContent).toBe('Night of the wolves');
    expect(element.textContent).toContain('More beasts');
  });

  it('says once that it was closed', () => {
    const fixture = TestBed.createComponent(FloatingHostComponent);
    fixture.detectChanges();
    fixture.nativeElement.querySelector('app-close-button ion-button').click();
    expect(fixture.componentInstance.closed).toBe(1);
  });

  describe('opened', () => {
    let modal: HTMLIonModalElement;

    async function open(position: FloatingPosition, tall = 40) {
      modal = await TestBed.inject(ModalController).create({component: FloatingHostComponent, componentProps: {tall}, ...FLOATING_OPTIONS[position]});
      await modal.present();
      const box = modal.querySelector('app-floating-modal')!.getBoundingClientRect();
      return {box, above: box.top, below: window.innerHeight - box.bottom};
    }

    afterEach(() => modal.dismiss());

    it('is as tall as its content, 16px from the bottom', async () => {
      const {box, below} = await open('bottom');
      expect(box.height).toBeGreaterThan(80);
      expect(box.height).toBeLessThan(window.innerHeight - 40);
      expect(below).toBeCloseTo(16, 0);
    });

    it('is in the middle', async () => {
      const {above, below} = await open('middle');
      expect(Math.abs(above - below)).toBeLessThan(2);
    });

    it('stays on the screen and scrolls when there is too much in it', async () => {
      const {above, below} = await open('middle', 3000);
      expect(above).toBeGreaterThanOrEqual(15);
      expect(below).toBeGreaterThanOrEqual(15);
      const scroll = modal.querySelector('.scroll')!;
      expect(scroll.scrollHeight).toBeGreaterThan(scroll.clientHeight);
    });

    it('leaves the rest of the screen to the backdrop, so that a tap there closes it', async () => {
      const {box} = await open('bottom');
      const beside = document.elementFromPoint(box.left + box.width / 2, box.top - 10);
      expect(beside).toBe(modal); // Its backdrop is in the shadow root
    });
  });
});
