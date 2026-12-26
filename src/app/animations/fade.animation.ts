import {Animation, createAnimation} from '@ionic/core';

// For a modal that covers the whole screen
export function fadeInAnimation(modal: HTMLElement): Animation {
  return fade(modal, '0', '1');
}

export function fadeOutAnimation(modal: HTMLElement): Animation {
  return fade(modal, '1', '0');
}

function fade(modal: HTMLElement, from: string, to: string): Animation {
  return createAnimation()
    .addElement(modal.shadowRoot!.querySelector('.modal-wrapper')!)
    .duration(250)
    .easing('ease-out')
    .fromTo('opacity', from, to)
    .fromTo('transform', 'none', 'none'); // Ionic starts it out of place
}
