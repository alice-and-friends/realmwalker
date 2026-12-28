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

@Component({selector: 'app-bar-host', template: '', standalone: false})
class BarHostComponent {}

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

// Ionic does this itself for content it can find, but not this deep in a modal
describe('FullScreenModalComponent above the home bar of an iPhone', () => {
  const room = (tag: string, footer: string) => {
    TestBed.configureTestingModule({imports: [ModalsModule], declarations: [BarHostComponent], schemas: [CUSTOM_ELEMENTS_SCHEMA]});
    TestBed.overrideTemplate(BarHostComponent, `<${tag}><ion-content></ion-content>${footer}</${tag}>`);
    const element: HTMLElement = TestBed.createComponent(BarHostComponent).nativeElement;
    element.style.setProperty('--ion-safe-area-bottom', '34px');
    return getComputedStyle(element.querySelector('ion-content')!).getPropertyValue('--internal-content-safe-area-padding-bottom').trim();
  };

  it('leaves room below the content', () => expect(room('app-full-screen-modal', '')).toBe('34px'));
  it('leaves that to the footer if there is one', () => expect(room('app-full-screen-modal', '<ion-footer></ion-footer>')).not.toBe('34px'));
  it('is not for sheets, as in Ionic', () => expect(room('app-sheet', '')).not.toBe('34px'));
});
