import {Component} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {ButtonKind, ButtonSize} from './button.component';
import {ButtonModule} from './button.module';

@Component({
  template: `
    <div style="box-sizing: content-box; padding: 40px; width: 300px">
      <button appButton [kind]="kind" [size]="size" [disabled]="disabled" [busy]="busy" [busyLabel]="busyLabel"
              aria-label="Name" (click)="presses = presses + 1">{{label}}</button>
    </div>`,
  standalone: false,
})
class HostComponent {
  kind: ButtonKind = 'primary';
  size: ButtonSize = 'full';
  disabled = false;
  busy = false;
  busyLabel = '';
  label = 'Equip';
  presses = 0;
}

@Component({
  template: `<button appButton disabled>Off</button><button appButton type="submit">Send</button>`,
  standalone: false,
})
class PlainAttributesComponent {}

@Component({
  template: `
    <div style="width: 300px; display: flex; flex-direction: column">
      <button appButton class="placed">Equip</button>
      <button appButton size="compact">−</button>
      <button appButton size="icon">x</button>
    </div>
    <div style="width: 300px; display: flex">
      <button appButton>Equip</button>
      <button appButton size="compact">−</button>
      <button appButton size="icon">x</button>
    </div>`,
  styles: ['.placed {margin-top: 24px; width: 50%}'],
  standalone: false,
})
class LayoutComponent {}

describe('ButtonComponent', () => {
  let fixture: ComponentFixture<HostComponent>;

  function show(values: Partial<HostComponent> = {}) {
    TestBed.configureTestingModule({imports: [ButtonModule], declarations: [HostComponent]});
    fixture = TestBed.createComponent(HostComponent);
    document.body.appendChild(fixture.nativeElement); // elementFromPoint and sizes need it on the page
    Object.assign(fixture.componentInstance, values);
    fixture.detectChanges();
    return fixture.nativeElement.querySelector('button') as HTMLButtonElement;
  }

  afterEach(() => fixture?.nativeElement.remove());

  // What a tap this far above or below the middle, or to its side, lands on
  function tapAt(button: HTMLElement, x: number, y: number) {
    button.scrollIntoView({block: 'center'});
    const box = button.getBoundingClientRect();
    return document.elementFromPoint(box.left + box.width / 2 + x, box.top + box.height / 2 + y);
  }

  it('is as wide as its place and 52px tall', () => {
    const box = show().getBoundingClientRect();
    expect(box.height).toBe(52);
    expect(box.width).toBe(300);
  });

  const colors: [ButtonKind, string, string][] = [
    ['primary', 'rgb(244, 245, 248)', 'rgb(0, 0, 0)'],
    ['secondary', 'rgb(38, 38, 38)', 'rgb(255, 255, 255)'],
    ['destructive', 'rgb(165, 41, 42)', 'rgb(255, 255, 255)'],
    ['success', 'rgb(43, 163, 41)', 'rgb(255, 255, 255)'],
  ];
  colors.forEach(([kind, background, text]) => {
    it(`has the color of today's ${kind} button`, () => {
      const style = getComputedStyle(show({kind}));
      expect(style.backgroundColor).toBe(background);
      expect(style.color).toBe(text);
    });
  });

  (['full', 'compact', 'icon'] as ButtonSize[]).forEach(size => {
    it(`has the same corners in size ${size}`, () => {
      expect(getComputedStyle(show({size})).borderRadius).toBe('6px');
    });

    it(`can't be pressed while disabled or busy in size ${size}`, () => {
      const button = show({size, disabled: true});
      expect(getComputedStyle(button).opacity).toBe('0.4');
      button.click();
      Object.assign(fixture.componentInstance, {disabled: false, busy: true});
      fixture.changeDetectorRef.markForCheck();
      fixture.detectChanges();
      expect(button.disabled).toBeTrue();
      expect(getComputedStyle(button).opacity).toBe('0.4');
      button.click();
      expect(fixture.componentInstance.presses).toBe(0);
    });
  });

  (['compact', 'icon'] as ButtonSize[]).forEach(size => {
    it(`looks small but takes taps in 48px in size ${size}`, () => {
      const button = show({size, label: '−'});
      expect(button.getBoundingClientRect().height).toBe(34);
      expect(button.getBoundingClientRect().width).toBe(34); // Or the taps beside it prove nothing
      expect(tapAt(button, 0, -23)).toBe(button);
      expect(tapAt(button, 0, 23)).toBe(button);
      expect(tapAt(button, -23, 0)).toBe(button);
      expect(tapAt(button, 23, 0)).toBe(button);
      expect(tapAt(button, 0, 26)).not.toBe(button);
    });
  });

  it('lets the screen place and size it', () => {
    TestBed.configureTestingModule({imports: [ButtonModule], declarations: [LayoutComponent]});
    const layout = TestBed.createComponent(LayoutComponent);
    document.body.appendChild(layout.nativeElement);
    layout.detectChanges();
    const buttons: HTMLElement[] = [...layout.nativeElement.querySelectorAll('button')];
    // The outcome must not depend on whether the button's styles or the screen's came to the page last
    const styles = [...document.head.querySelectorAll('style')].filter(style => style.textContent!.includes('.rw-button'));
    const placed = () => [getComputedStyle(buttons[0]).marginTop, buttons[0].getBoundingClientRect().width];
    const first = placed();
    styles.forEach(style => document.head.append(style));
    const last = placed();
    const small = [1, 2, 4, 5].map(index => buttons[index].getBoundingClientRect()).map(({width, height}) => [width, height]);
    layout.nativeElement.remove();
    expect(styles.length).toBeGreaterThan(0);
    expect(first).toEqual(['24px', 150]);
    expect(last).toEqual(['24px', 150]);
    expect(small).toEqual([[34, 34], [34, 34], [34, 34], [34, 34]]); // Not stretched
  });

  it('keeps its size while an icon button is busy', () => {
    const box = show({size: 'icon', busy: true}).getBoundingClientRect();
    expect([box.width, box.height]).toEqual([34, 34]);
  });

  it('shows a spinner and what it is doing while busy', () => {
    const button = show({busy: true, busyLabel: 'Equipping'});
    expect(button.querySelector('ion-spinner')).not.toBeNull();
    expect(button.innerText.trim()).toBe('Equipping');
  });

  it('keeps its own label while busy without another one', () => {
    const button = show({busy: true});
    expect(button.querySelector('ion-spinner')).not.toBeNull();
    expect(button.innerText.trim()).toBe('Equip');
  });

  it('shows only the spinner in an icon button', () => {
    const button = show({size: 'icon', busy: true, busyLabel: 'Closing'});
    expect(button.querySelector('ion-spinner')).not.toBeNull();
    expect(button.innerText.trim()).toBe('');
    expect(button.getAttribute('aria-label')).toBe('Name');
  });

  it('gets its label back after being busy', () => {
    const button = show({busy: true, busyLabel: 'Equipping'});
    fixture.componentInstance.busy = false;
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    expect(button.querySelector('ion-spinner')).toBeNull();
    expect(button.innerText.trim()).toBe('Equip');
    button.click();
    expect(fixture.componentInstance.presses).toBe(1);
  });

  it('takes plain attributes, and never submits by accident', () => {
    TestBed.configureTestingModule({imports: [ButtonModule], declarations: [PlainAttributesComponent]});
    const plain = TestBed.createComponent(PlainAttributesComponent);
    plain.detectChanges();
    const [off, send] = plain.nativeElement.querySelectorAll('button');
    expect(off.disabled).toBeTrue();
    expect(off.type).toBe('button');
    expect(send.type).toBe('submit');
  });
});
