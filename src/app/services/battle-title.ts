import {ActiveBattle} from "../models/user";

// "a Troll", "an Ink Blob", "Alice" for another player. Null when the server gives no name.
export function opponentWithArticle({opponentName, opponentType}: ActiveBattle): string | null {
  return opponentName ? opponentArticle({opponentName, opponentType}) + opponentName : null;
}

// "a " or "an ", nothing for another player
export function opponentArticle({opponentName, opponentType}: Pick<ActiveBattle, 'opponentName' | 'opponentType'>): string {
  return !opponentName || opponentType === 'user' ? '' : article(opponentName) + ' ';
}

// Crossed swords when the server names no icon
export function opponentIcon({opponentIcon: icon}: ActiveBattle): string {
  return icon ? `/assets/icon/monster/${icon}.svg` : '/assets/icon/light-sabers.svg';
}

// By sound, as far as spelling tells: an Ink Blob, a Unicorn
function article(name: string): string {
  return /^(?!uni|eu|one\b)[aeiou]/i.test(name) ? 'an' : 'a';
}
