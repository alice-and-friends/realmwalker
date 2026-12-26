import {ActiveBattle} from "../models/user";

// "a Troll", "an Ink Blob", "Alice" for another player. Null when the server gives no name.
export function opponentWithArticle({opponentName, opponentType}: ActiveBattle): string | null {
  if (!opponentName || opponentType === 'user') return opponentName || null;
  return `${article(opponentName)} ${opponentName}`;
}

// By sound, as far as spelling tells: an Ink Blob, a Unicorn
function article(name: string): string {
  return /^(?!uni|eu|one\b)[aeiou]/i.test(name) ? 'an' : 'a';
}
