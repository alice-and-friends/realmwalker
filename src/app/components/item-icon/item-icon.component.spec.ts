import {CUSTOM_ELEMENTS_SCHEMA} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {UserService} from '../../services/user.service';
import {ItemIconComponent} from './item-icon.component';

describe('ItemIconComponent', () => {
  function show(activeUser: any, data: object = {}, count?: number): HTMLElement {
    TestBed.configureTestingModule({
      declarations: [ItemIconComponent],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
      providers: [{provide: UserService, useValue: {activeUser}}],
    });
    const fixture = TestBed.createComponent(ItemIconComponent);
    fixture.componentInstance.item = {icon: '', rarity: 'epic', ...data} as any;
    fixture.componentInstance.count = count;
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  const iconClasses = (activeUser: any) => show(activeUser).querySelector('ion-icon')!.classList;
  const badge = (data: object, count?: number) => show(undefined, data, count).querySelector('.count')?.textContent?.trim();

  it('frames the item by rarity when the player wants that', () => {
    const classes = iconClasses({preferences: {itemFrames: 'Rarity'}});
    expect(classes).toContain('rw-list-item-icon');
    expect(classes).toContain('item-frame');
    expect(classes).toContain('frame-color-epic');
  });

  it('frames every item alike when the player wants a plain frame', () => {
    const classes = iconClasses({preferences: {itemFrames: 'Plain'}});
    expect(classes).toContain('item-frame');
    expect(classes).not.toContain('frame-color-epic');
  });

  it('shows no frame for None', () => {
    expect(iconClasses({preferences: {itemFrames: 'None'}})).not.toContain('item-frame');
  });

  it('shows no frame without a player', () => {
    const classes = iconClasses(undefined);
    expect(classes).toContain('rw-list-item-icon');
    expect(classes).not.toContain('item-frame');
  });

  it('labels a stack with how many it holds', () => {
    expect(badge({quantity: 5})).toBe('5x');
  });

  it('puts no label on a single thing', () => {
    expect(badge({quantity: 1})).toBeUndefined();
  });

  it('shows the count it is told to, even one', () => {
    expect(badge({quantity: 5}, 1)).toBe('1x');
  });
});
