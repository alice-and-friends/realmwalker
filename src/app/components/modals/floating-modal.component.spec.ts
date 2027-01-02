import {CUSTOM_ELEMENTS_SCHEMA, Component} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {FLOATING_OPTIONS} from './floating-modal.component';
import {ModalsModule} from './modals.module';

@Component({
  selector: 'app-floating-host',
  template: `<app-floating-modal heading="Night of the wolves" [above]="above" (closed)="closed = closed + 1">
    <p [style.height.px]="tall">More beasts roam the realm tonight.</p>
  </app-floating-modal>`,
  standalone: false,
})
class FloatingHostComponent {
  above = 'Event';
  closed = 0;
  tall = 40;
}

// Without the real Ionic, which would stay on for the tests after these. Where it puts the modal is in Storybook: Floating Modal, Try it
describe('FloatingModalComponent', () => {
  function show(props: Partial<FloatingHostComponent> = {}) {
    TestBed.configureTestingModule({imports: [ModalsModule], declarations: [FloatingHostComponent], schemas: [CUSTOM_ELEMENTS_SCHEMA]});
    const fixture = TestBed.createComponent(FloatingHostComponent);
    Object.assign(fixture.componentInstance, props);
    fixture.detectChanges();
    return {host: fixture.componentInstance, modal: (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('app-floating-modal')!};
  }

  it('has the shared X, a line above the heading, the heading and the content', () => {
    const {modal} = show();
    expect(modal.querySelectorAll('app-close-button').length).toBe(1);
    expect(modal.querySelector('small')!.textContent).toBe('Event');
    expect(modal.querySelector('h1')!.textContent).toBe('Night of the wolves');
    expect(modal.textContent).toContain('More beasts');
  });

  it('has no line above the heading unless there is one', () => expect(show({above: ''}).modal.querySelector('small')).toBeNull());

  it('says once that it was closed', () => {
    const {host, modal} = show();
    modal.querySelector<HTMLElement>('app-close-button ion-button')!.click();
    expect(host.closed).toBe(1);
  });

  it('is as tall as its content', () => {
    const {modal} = show();
    expect(modal.offsetHeight).toBeGreaterThan(80);
    expect(modal.offsetHeight).toBeLessThan(200);
  });

  it('scrolls inside when there is too much in it, and the X stays', () => {
    const {modal} = show({tall: 3000});
    const scroll = modal.querySelector('.scroll')!;
    expect(modal.offsetHeight).toBeLessThanOrEqual(window.innerHeight - 32);
    expect(scroll.scrollHeight).toBeGreaterThan(scroll.clientHeight);
    expect(scroll.querySelector('app-close-button')).toBeNull();
  });

  it('opens in the same frame in both positions', () => {
    expect(FLOATING_OPTIONS.middle.cssClass).toBe('framed-modal');
    expect(FLOATING_OPTIONS.bottom.cssClass).toEqual(['framed-modal', 'at-bottom']);
  });
});
