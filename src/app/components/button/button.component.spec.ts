import {CommonModule} from '@angular/common';
import {Component} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {initialize} from '@ionic/core/components';
import {defineCustomElement} from '@ionic/core/components/ion-button.js';
import {ButtonKind, ButtonSize} from './button.component';
import {ButtonModule} from './button.module';

@Component({
  template: `
    <div [style.display]="display" style="flex-direction: column; box-sizing: content-box; padding: 40px; width: 300px">
      <app-button [kind]="kind" [size]="size" [disabled]="disabled" [busy]="busy" [busyLabel]="busyLabel" [seeThrough]="seeThrough"
                  aria-label="Name" (click)="presses = presses + 1">@if (icon) {<i slot="start">x</i>}{{label}}</app-button>
    </div>`,
  standalone: false,
})
class HostComponent {
  kind: ButtonKind = 'primary';
  size: ButtonSize = 'full';
  disabled = false;
  busy = false;
  busyLabel = '';
  seeThrough = false;
  label = 'Equip';
  presses = 0;
  icon = false;
  display = 'block';
}

// Ionic draws an element a moment after it is on the page
async function drawn(button: Element) {
  while (!button.shadowRoot?.querySelector('button')) await new Promise(resolve => setTimeout(resolve));
  await new Promise(resolve => setTimeout(resolve, 50));
}

describe('ButtonComponent', () => {
  // Only the button: with all of Ionic on the page, other tests read empty labels
  beforeAll(() => {
    initialize();
    defineCustomElement();
  });

  let fixture: ComponentFixture<HostComponent>;

  async function show(values: Partial<HostComponent> = {}, mode = 'md') {
    TestBed.configureTestingModule({imports: [CommonModule, ButtonModule], declarations: [HostComponent]});
    fixture = TestBed.createComponent(HostComponent);
    fixture.nativeElement.setAttribute('mode', mode); // Ionic draws what is inside in this mode
    // Its own colors, not those of the mode the computer is in
    ['', '-border', '-text'].forEach(part => fixture.nativeElement.style.setProperty('--button-secondary' + part, 'initial'));
    document.body.appendChild(fixture.nativeElement); // elementFromPoint and sizes need it on the page
    await change(values);
    return fixture.nativeElement.querySelector('ion-button') as HTMLIonButtonElement;
  }

  async function change(values: Partial<HostComponent>) {
    Object.assign(fixture.componentInstance, values);
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    await drawn(fixture.nativeElement.querySelector('ion-button'));
  }

  afterEach(() => fixture?.nativeElement.remove());

  const native = (button: HTMLElement) => button.shadowRoot!.querySelector('button')!;

  // What a tap this far above or below the middle, or to its side, lands on
  function tapAt(button: HTMLElement, x: number, y: number) {
    button.scrollIntoView({block: 'center'});
    const box = button.getBoundingClientRect();
    return document.elementFromPoint(box.left + box.width / 2 + x, box.top + box.height / 2 + y);
  }

  // Ionic's own buttons, as on Android, whose measures this one keeps
  const plainButtons: [string, ButtonKind, ButtonSize, object][] = [
    ['Battle', 'realmwalker-brand', 'full', {expand: 'block', color: 'danger'}],
    ['Change equipment', 'secondary', 'full', {expand: 'block', color: 'dark', fill: 'outline'}],
    ['Buy', 'primary', 'compact', {size: 'small', color: 'dark'}],
    ['Unequip', 'secondary', 'compact', {size: 'small', color: 'dark', fill: 'outline'}],
  ];
  plainButtons.forEach(([name, kind, size, settings]) => ['md', 'ios'].forEach(mode => {
    it(`has the size, margins and letters of ${name} on Android when shown in ${mode}`, async () => {
      const icon = '<ion-icon slot="start"></ion-icon>';
      const button = await show({kind, size, label: name}, mode);
      button.insertAdjacentHTML('afterbegin', icon);
      const plain = Object.assign(document.createElement('ion-button'), settings, {mode: 'md', innerHTML: icon + name});
      const place = document.createElement('div');
      place.style.cssText = 'width: 300px; font-family: Roboto, "Helvetica Neue", sans-serif';
      place.append(plain);
      fixture.nativeElement.append(place);
      await drawn(plain);
      const look = (each: HTMLElement) => {
        const {textTransform, letterSpacing, fontFamily, fontSize, fontWeight, boxShadow} = getComputedStyle(native(each));
        const {width, height} = native(each).getBoundingClientRect();
        return {textTransform, letterSpacing, fontFamily, fontSize, fontWeight, boxShadow, width, height, margin: getComputedStyle(each).margin};
      };
      // A full button fills its place, and leaves the space around it to the screen
      const own = size === 'full' ? {width: 300, margin: '0px'} : {};
      expect(look(button)).toEqual({...look(plain), ...own});
    });
  }));

  (['full', 'compact'] as ButtonSize[]).forEach(size => {
    it(`has a thin gray line around dark gray as secondary in size ${size}`, async () => {
      const style = getComputedStyle(native(await show({kind: 'secondary', size})));
      expect(style.border).toBe('1px solid rgb(89, 89, 89)');
      expect(style.backgroundColor).toBe('rgb(38, 38, 38)');
      expect(style.color).toBe('rgb(255, 255, 255)');
      expect(style.borderRadius).toBe('6px');
    });
  });

  it('is light gray as secondary where the theme says so', async () => {
    const button = await show({kind: 'secondary'});
    [['--button-secondary', 'rgb(228, 229, 233)'], ['--button-secondary-border', 'rgb(181, 182, 186)'], ['--button-secondary-text', 'rgb(0, 0, 0)']]
      .forEach(([name, color]) => fixture.nativeElement.style.setProperty(name, color));
    await new Promise(resolve => setTimeout(resolve, 300)); // Ionic fades between colors
    const style = getComputedStyle(native(button));
    expect([style.backgroundColor, style.borderColor, style.color]).toEqual(['rgb(228, 229, 233)', 'rgb(181, 182, 186)', 'rgb(0, 0, 0)']);
    await change({seeThrough: true});
    await new Promise(resolve => setTimeout(resolve, 300));
    expect(getComputedStyle(native(button)).backgroundColor).toBe('color(srgb 0.894118 0.898039 0.913725 / 0.8)');
  });

  const colors: [ButtonKind, string][] = [['primary', 'dark'], ['realmwalker-brand', 'danger'], ['destructive', 'danger'], ['success', 'success']];
  colors.forEach(([kind, color]) => {
    it(`has the game's ${color} color as ${kind}`, async () => {
      const button = await show({kind});
      expect(button.classList).toContain(`ion-color-${color}`);
      expect(button.classList).toContain('button-solid');
      expect(getComputedStyle(native(button)).borderRadius).toBe('6px');
    });
  });

  (['primary', 'secondary', 'realmwalker-brand', 'destructive', 'success'] as ButtonKind[]).forEach(kind => {
    it(`lets the picture behind it through, but not through its text, as ${kind}`, async () => {
      const button = await show({kind});
      const solid = {...getComputedStyle(native(button))};
      await change({seeThrough: true});
      const style = getComputedStyle(native(button));
      expect(style.backgroundColor).toMatch(/ \/ 0\.8\)$/);
      expect(style.color).toBe(solid.color);
      expect([style.opacity, getComputedStyle(button).opacity]).toEqual(['1', '1']);
    });
  });

  it('lets a screen take its margin away', async () => {
    const button = await show({size: 'compact'});
    expect(getComputedStyle(button).margin).toBe('4px 2px');
    button.parentElement!.style.setProperty('--margin', '0');
    expect(getComputedStyle(button).margin).toBe('0px');
  });

  (['full', 'compact', 'icon'] as ButtonSize[]).forEach(size => {
    [{disabled: true}, {busy: true}].forEach(state => {
      it(`fades and can't be pressed while ${Object.keys(state)[0]} in size ${size}`, async () => {
        const button = await show({size, ...state});
        expect(getComputedStyle(button).opacity).toBe('0.5');
        expect(native(button).disabled).toBeTrue();
        native(button).click();
        (tapAt(button, 0, 0) as HTMLElement).click(); // Not on what is around the button either
        expect(fixture.componentInstance.presses).toBe(0);
      });
    });
  });

  (['compact', 'icon'] as ButtonSize[]).forEach(size => {
    it(`takes taps in 48px in size ${size}`, async () => {
      const button = await show({size, label: '−'});
      expect(button.getBoundingClientRect().height).toBeLessThan(40); // Or the taps beside it prove nothing
      expect(button.getBoundingClientRect().width).toBeLessThan(46);
      [[0, -23], [0, 23], [-23, 0], [23, 0]].forEach(([x, y]) => expect(tapAt(button, x, y)).toBe(button));
      expect(tapAt(button, 0, 26)).not.toBe(button);
      (tapAt(button, 0, 23) as HTMLElement).click();
      expect(fixture.componentInstance.presses).toBe(1);
    });
  });

  it('takes no taps beside it where a screen stretches it', async () => {
    const button = await show({size: 'compact', display: 'flex'});
    const tapped = tapAt(button, 0, 0);
    expect(button.contains(tapped)).toBeTrue();
    const host = button.parentElement!;
    expect(host.offsetWidth).toBe(300);
    const beside = tapAt(button, 200, 0);
    expect(host.contains(beside)).toBeFalse();
  });

  describe('below another one', () => {
    async function gap(styles = '', size: ButtonSize = 'full') {
      await show({size});
      const [place, first] = [fixture.nativeElement.firstElementChild, fixture.nativeElement.querySelector('app-button')] as HTMLElement[];
      place.style.cssText += styles;
      const second = first.cloneNode(true) as HTMLElement;
      place.append(document.createComment('*ngIf'), second);
      await drawn(second.querySelector('ion-button')!);
      return second.getBoundingClientRect().top - first.getBoundingClientRect().bottom;
    }

    ['display: block', 'display: flex', 'display: grid'].forEach(styles => {
      it(`keeps 8px in a screen with ${styles}`, async () => expect(await gap(styles)).toBe(8));
    });

    it('adds nothing where a screen puts them side by side', async () => {
      expect(await gap('display: flex; flex-direction: row; --button-gap: 0')).toBe(-36);
    });

    it('leaves small ones alone', async () => {
      await gap('', 'compact');
      expect([...fixture.nativeElement.querySelectorAll('app-button')].map((button: any) => getComputedStyle(button).marginTop)).toEqual(['0px', '0px']);
    });
  });

  it('has no background as an icon on a picture', async () => {
    const button = await show({size: 'icon', seeThrough: true});
    expect(getComputedStyle(native(button)).backgroundColor).toBe('rgba(0, 0, 0, 0)');
  });

  it('shows the spinner in place of its icon while busy without another label', async () => {
    await show({icon: true, busy: true});
    const icon = fixture.nativeElement.querySelector('i') as HTMLElement;
    expect(fixture.nativeElement.querySelector('ion-spinner')).not.toBeNull();
    expect(getComputedStyle(icon).display).toBe('none');
    await change({busy: false});
    expect(getComputedStyle(fixture.nativeElement.querySelector('i')).display).not.toBe('none');
  });

  it('shows a spinner and what it is doing while busy, and its label again after', async () => {
    const button = await show({busy: true, busyLabel: 'Equipping'});
    expect(button.querySelector('ion-spinner')).not.toBeNull();
    expect(button.textContent!.trim()).toBe('Equipping');
    await change({busy: false});
    expect(button.querySelector('ion-spinner')).toBeNull();
    expect(button.textContent!.trim()).toBe('Equip');
    native(button).click();
    expect(fixture.componentInstance.presses).toBe(1);
  });

  (['primary', 'success'] as ButtonKind[]).forEach(kind => (['full', 'icon'] as ButtonSize[]).forEach(size => {
    it(`has a spinner in the color of its text as ${kind} in size ${size}`, async () => {
      const button = await show({kind, size, busy: true, busyLabel: 'Taking'});
      const spinner = getComputedStyle(button.querySelector('ion-spinner')!);
      expect(spinner.color).toBe(getComputedStyle(native(button)).color);
      expect(spinner.marginRight).toBe(size === 'icon' ? '0px' : '8px');
    });
  }));

  it('keeps its own label while busy without another one', async () => {
    const button = await show({busy: true});
    expect(button.querySelector('ion-spinner')).not.toBeNull();
    expect(button.textContent!.trim()).toBe('Equip');
  });

  it('shows only the spinner in an icon button', async () => {
    const button = await show({size: 'icon', busy: true, busyLabel: 'Closing'});
    expect(button.querySelector('ion-spinner')).not.toBeNull();
    expect(button.textContent!.trim()).toBe('');
  });

  it('gives its name to the real button', async () => {
    const button = await show();
    expect(native(button).getAttribute('aria-label')).toBe('Name');
    expect(button.parentElement!.hasAttribute('aria-label')).toBeFalse();
  });
});
