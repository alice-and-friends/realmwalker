import {TestBed} from '@angular/core/testing';
import {InventoryItem} from "../../models/inventory-item";
import {UserService} from "../../services/user.service";
import {ItemListModule} from "../item-list/item-list.module";
import {SplitStackComponent} from "./split-stack.component";

describe('SplitStackComponent', () => {
  function show(quantity: number) {
    TestBed.configureTestingModule({imports: [ItemListModule], providers: [{provide: UserService, useValue: {}}]});
    const fixture = TestBed.createComponent(SplitStackComponent);
    fixture.componentRef.setInput('item', new InventoryItem({id: 1, icon: 'x', name: 'Small Emerald', quantity}));
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    const button = (name: string) => element.querySelector(`[aria-label="${name}"], .${name}`) as HTMLElement & {disabled: boolean};
    return {
      fixture, button,
      press: (name: string) => { button(name).click(); fixture.detectChanges(); },
      badges: () => [...element.querySelectorAll('.count')].map(count => count.textContent!.trim()),
      chosen: () => element.querySelector('.amount')!.textContent!.trim(),
    };
  }

  it('starts with half, and shows what stays behind', () => {
    const {badges, chosen, fixture} = show(5);
    expect(fixture.nativeElement.textContent).toContain('Split Small Emerald into two stacks?');
    expect(badges()).toEqual(['5x', '3x']);
    expect(chosen()).toBe('2x');
  });

  it('takes at least one and leaves at least one', () => {
    const {press, button, chosen, badges} = show(3);
    expect(button('One less').disabled).toBeTrue();
    press('One more');
    expect(chosen()).toBe('2x');
    expect(badges()).toEqual(['3x', '1x']);
    expect(button('One more').disabled).toBeTrue();
  });

  it('asks for the chosen amount, or for nothing', () => {
    const {fixture, press} = show(5);
    let amount: number | undefined, cancelled = false;
    fixture.componentInstance.split.subscribe((value: number) => amount = value);
    fixture.componentInstance.cancel.subscribe(() => cancelled = true);
    press('One more');
    press('confirm');
    press('dismiss');
    expect(amount).toBe(3);
    expect(cancelled).toBeTrue();
  });

  it('answers with two shared buttons, and Split stands out', () => {
    const {fixture} = show(3);
    const answers = [...fixture.nativeElement.querySelectorAll('.answers app-button ion-button')] as any[];
    expect(answers.map(button => [button.textContent.trim(), button.fill, button.color])).toEqual([['Cancel', 'outline', undefined], ['Split', 'solid', 'dark']]);
  });

  it('has small buttons for the amount, like Equip in the list', () => {
    const {fixture} = show(3);
    const sizes = [...fixture.nativeElement.querySelectorAll('.stepper ion-button')].map((button: any) => button.size);
    expect(sizes).toEqual(['small', 'small']);
  });

  // Ionic's side padding made each button draw wider than its 44px, over the number on one side
  it('keeps the buttons inside their own width', () => {
    const style = getComputedStyle(show(3).button('stepper ion-button'));
    expect([style.getPropertyValue('--padding-start').trim(), style.getPropertyValue('--padding-end').trim()]).toEqual(['0', '0']);
  });
});
