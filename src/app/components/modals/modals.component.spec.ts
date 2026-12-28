import {CUSTOM_ELEMENTS_SCHEMA, Component} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {ModalsModule} from './modals.module';

const inside = (tag: string) => `
  <${tag} heading="Encounter" (closed)="closed = closed + 1"><ion-content>Scorpion</ion-content><ion-footer>Onwards</ion-footer></${tag}>
  <${tag}><div modalHeading>Battle site</div></${tag}>`;

@Component({selector: 'app-sheet-host', template: inside('app-sheet'), standalone: false})
class SheetHostComponent { closed = 0; }

@Component({selector: 'app-full-screen-host', template: inside('app-full-screen-modal'), standalone: false})
class FullScreenHostComponent { closed = 0; }

[{name: 'SheetComponent', host: SheetHostComponent}, {name: 'FullScreenModalComponent', host: FullScreenHostComponent}].forEach(({name, host}) => describe(name, () => {
  function show() {
    TestBed.configureTestingModule({imports: [ModalsModule], declarations: [SheetHostComponent, FullScreenHostComponent], schemas: [CUSTOM_ELEMENTS_SCHEMA]});
    const fixture = TestBed.createComponent<SheetHostComponent | FullScreenHostComponent>(host);
    fixture.detectChanges();
    const [first, second]: HTMLElement[] = [...fixture.nativeElement.children];
    return {fixture, first, second};
  }

  it('has a heading, the shared X, and the content and footer below it', () => {
    const {first} = show();
    expect([...first.children].map(({tagName}) => tagName)).toEqual(['ION-HEADER', 'ION-CONTENT', 'ION-FOOTER']);
    expect(first.querySelector('ion-title')!.textContent).toBe('Encounter');
    expect(first.querySelectorAll('ion-header app-close-button').length).toBe(1);
  });

  it('says once that it was closed', () => {
    const {fixture, first} = show();
    first.querySelector<HTMLElement>('ion-button')!.click();
    expect(fixture.componentInstance.closed).toBe(1);
  });

  it('takes another heading in place of the plain one', () => {
    const {second} = show();
    expect(second.querySelector('ion-title')).toBeNull();
    expect(second.querySelector('ion-header')!.textContent).toContain('Battle site');
    expect(second.querySelector('[modalHeading]')!.slot).toBe(''); // Or the toolbar has no place for it
  });
}));
