// Runs a check with light mode's button colors on the page, whatever mode the computer is in
export function inLightMode(check: () => void) {
  const colors = {'--ion-color-dark': '#222428', '--ion-color-dark-contrast': '#ffffff', '--button-secondary': '#e4e5e9'};
  Object.entries(colors).forEach(([name, color]) => document.body.style.setProperty(name, color));
  try {
    check();
  } finally {
    Object.keys(colors).forEach(name => document.body.style.removeProperty(name));
  }
}

export function buttonColors(element: Element) {
  const style = getComputedStyle(element);
  return ['--ion-color-dark', '--ion-color-dark-contrast', '--button-secondary'].map(name => style.getPropertyValue(name).trim());
}

export const DARK_MODE = ['#f4f5f8', '#000000', '#262626'];
