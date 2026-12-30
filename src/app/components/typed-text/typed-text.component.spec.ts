import {ComponentFixture, TestBed} from '@angular/core/testing';
import {TextPart} from "../../models/typed-text";
import {TypedTextComponent} from './typed-text.component';
import {TypedTextModule} from "./typed-text.module";

describe('TypedTextComponent', () => {
  let fixture: ComponentFixture<TypedTextComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({imports: [TypedTextModule]});
    fixture = TestBed.createComponent(TypedTextComponent);
  });

  const element = (): HTMLElement => fixture.nativeElement;

  function show(text: string, parts?: TextPart[]) {
    fixture.componentRef.setInput('text', text);
    fixture.componentRef.setInput('parts', parts);
    fixture.detectChanges();
  }

  const strike = [
    {text: 'You strike the ladybug for '}, {text: '4', damageType: 'piercing'}, {text: ' with Venom Strike. The ladybug is affected by '},
    {text: 'poison', damageType: 'poison'}, {text: '.'},
  ];
  const line = strike.map(({text}) => text).join('');

  it('colors only the parts with a damage type, all with the same shadow', () => {
    show(line, strike);
    expect(element().querySelector('.shown')!.textContent).toBe(line);
    const colored = Array.from(element().querySelectorAll('.damage-type'));
    expect(colored.map(part => [part.textContent, getComputedStyle(part).color])).toEqual([['4', 'rgb(255, 85, 85)'], ['poison', 'rgb(123, 219, 44)']]);
    expect(colored.map(part => getComputedStyle(part).textShadow)).toEqual(Array(2).fill('rgb(0, 0, 0) 0px 1px 2px, rgb(0, 0, 0) 0px 0px 3px'));
  });

  it('shows muted parts in grey, also in a line without a damage type', () => {
    const muted = {text: ' (3 overkill)', muted: true};
    const mutedPart = () => element().querySelector('.muted')!;
    const color = () => getComputedStyle(mutedPart()).color;
    element().style.setProperty('--ion-color-medium', '#989aa2');

    show(line + muted.text, [...strike, muted]);
    expect([mutedPart().textContent, color()]).toEqual([muted.text, 'rgb(152, 154, 162)']);
    expect(element().querySelectorAll('.muted').length).toBe(1);
    expect(element().querySelector('.spoken')!.textContent).toBe(line + muted.text);

    show('You win. (3 overkill)', [{text: 'You win.'}, muted]);
    expect([mutedPart().textContent, color()]).toEqual([muted.text, 'rgb(152, 154, 162)']);
  });

  it('gives screen readers the line in one piece', () => {
    show(line, strike);
    expect(element().querySelector('.shown')!.getAttribute('aria-hidden')).toBe('true');
    expect(element().querySelector('.spoken')!.childNodes.length).toBe(1);
    expect(element().querySelector('.spoken')!.textContent).toBe(line);
  });

  it('is plain without parts, or without a damage type in them', () => {
    show('You miss.');
    expect(element().textContent).toBe('You miss.');
    show('You miss.', [{text: 'You miss.'}]);
    expect(element().textContent).toBe('You miss.');
    expect(element().querySelector('[aria-hidden]')).toBeNull();
  });

  it('never reads a text as HTML', () => {
    show('<b>Bob</b> 5', [{text: '<b>Bob</b> '}, {text: '5', damageType: 'fire'}]);
    expect(element().querySelector('b')).toBeNull();
    expect(element().querySelector('.shown')!.textContent).toBe('<b>Bob</b> 5');
  });
});
