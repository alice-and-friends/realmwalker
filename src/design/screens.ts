// The screens of the game and the ways between them, for the page Screen Map. No game code uses this.
// Add a screen here when you add one to the game. screens.spec.ts compares the addresses with the app's.
// Pictures: screens/<id>.webp, 375 × 667, taken on 2026-12-28 with made-up data

export const KINDS = [
  {id: 'page', name: 'Page', color: '#8ab4f8', what: 'Has its own address and fills the screen.', out: 'Differs: see each page.'},
  {id: 'full', name: 'Full-screen modal', color: '#c58af9', what: 'Opens over the page you are on and covers all of it. On a wide screen it is a box in the middle, except the battle log and the monster in the compendium.',
    out: 'X or Close, and Back on Android. Where it is a box, also a tap beside it.'},
  {id: 'sheet', name: 'Sheet', color: '#81c995', what: 'A modal that slides up over part of the screen and can be dragged. What you came from stays in sight above it.',
    out: 'Swipe down, tap above it, or Back on Android. Those from the map also have an X or Close.'},
  {id: 'drawer', name: 'Drawer', color: '#fdd663', what: 'A modal that slides in from the right, 80% wide.', out: 'X, tap beside it, or Back on Android.'},
  {id: 'popup', name: 'Popup', color: '#ff8bcb', what: 'A box at the bottom, over a darkened map.', out: 'Only its own buttons.'},
  {id: 'question', name: 'Question', color: '#fcad70', what: 'A small box in the middle that wants an answer.', out: 'Its buttons, tap beside it, or Back on Android.'},
  {id: 'takeover', name: 'Takeover', color: '#f28b82', what: 'Takes the place of everything, often without you asking for it.', out: 'Only its own buttons.'},
] as const;

export interface Screen {
  id: string;
  name: string;
  kind: typeof KINDS[number]['id'];
  address?: string;
  leadsTo: {to: string; by: string}[];
  out?: string; // Where it differs from its kind
  byItself?: string; // When it shows without a way to it in the game
  noPicture?: true;
}

const toMap = (by: string) => ({to: 'map', by});

export const SCREENS: Screen[] = [
  {id: 'login', name: 'Login screen', kind: 'page', address: '/main-menu', leadsTo: [toMap('Play now')],
    out: 'Play now. Back does nothing here.', byItself: 'The game starts here. It also comes when the game doesn\'t know your position.'},
  {id: 'map', name: 'Map', kind: 'page', address: '/home',
    leadsTo: [
      {to: 'character', by: 'Inventory, or your name'}, {to: 'journal', by: 'Journal'}, {to: 'settings', by: 'Settings'},
      {to: 'monster', by: 'tap it'}, {to: 'site', by: 'tap it'}, {to: 'leyline', by: 'tap it'},
      {to: 'base', by: 'tap it'}, {to: 'npc', by: 'tap it'}, {to: 'renewable', by: 'tap it'}, {to: 'runestone', by: 'tap it'},
      {to: 'construction', by: 'Hammer, if you have no base'}, {to: 'event', by: 'Its round button'},
      {to: 'battle', by: 'Return, on the red strip during a battle'},
    ],
    out: 'Back on Android, or a swipe from the left edge on iPhone, goes to the login screen.'},
  {id: 'battle', name: 'Battle', kind: 'page', address: '/battle/:id',
    leadsTo: [{to: 'battle-log', by: 'Log'}, {to: 'battle-ending', by: 'Win, die or flee'}, {to: 'abandon-battle', by: 'Abandon battle, if the server doesn\'t answer'}],
    out: 'Flee, or play to the end. Back does nothing until then.'},
  {id: 'credits', name: 'Credits', kind: 'page', address: '/credits', leadsTo: [toMap('X')], out: 'X or Back. Both go to the map, not to Settings.'},
  {id: 'compendium', name: 'Compendium', kind: 'page', address: '/compendium/items, monsters, loot, equipment, weapons, portrait', leadsTo: [{to: 'compendium-monster', by: 'tap a monster, on the page monsters'}],
    out: 'No way out, and no links between the six pages. The picture shows monsters.', byItself: 'Alice\'s own tool. Only by typing the address.'},
  {id: 'callback', name: 'Callback', kind: 'page', address: '/callback', leadsTo: [], noPicture: true,
    out: 'No way out. It only says "Callback".', byItself: 'Only by typing the address. Logging in was meant to come here, but doesn\'t: it goes to the login screen.'},

  {id: 'character', name: 'Character', kind: 'full',
    leadsTo: [
      {to: 'item-sheet', by: 'tap an item'}, {to: 'are-you-sure', by: 'Equip, if something must come off'},
      {to: 'monster', by: 'X, if you came from there'},
    ],
    out: 'X. If you came from a monster, X goes back to it, but Back on Android goes to the map.'},
  {id: 'journal', name: 'Journal', kind: 'full', leadsTo: []},
  {id: 'base', name: 'Base', kind: 'full', leadsTo: []},
  {id: 'npc', name: 'NPC', kind: 'full', leadsTo: []},
  {id: 'renewable', name: 'Landmark: things to gather', kind: 'full', leadsTo: [], out: 'X, No thanks, or Back on Android.'},
  {id: 'runestone', name: 'Landmark: runestone', kind: 'full', leadsTo: [], out: 'X, Journey onwards, or Back on Android.'},
  {id: 'battle-log', name: 'Battle log', kind: 'full', leadsTo: [], out: 'Close, or Back on Android.'},
  {id: 'compendium-monster', name: 'Monster in the compendium', kind: 'full', leadsTo: [], out: 'Close, or Back on Android.'},

  {id: 'monster', name: 'Monster', kind: 'sheet',
    leadsTo: [{to: 'battle', by: 'Battle!'}, {to: 'character', by: 'Change equipment'}], out: 'Close, swipe down, tap the map, or Back on Android.'},
  {id: 'site', name: 'Battle site', kind: 'sheet', leadsTo: [], out: 'Close, Journey onwards, swipe down, tap the map, or Back on Android.'},
  {id: 'leyline', name: 'Landmark: ley line', kind: 'sheet', leadsTo: [], out: 'X, Journey onwards, swipe down, tap the map, or Back on Android.'},
  {id: 'item-sheet', name: 'Item', kind: 'sheet',
    leadsTo: [{to: 'split-stack', by: 'Split stack'}, {to: 'are-you-sure', by: 'Equip, if something must come off'}],
    out: 'Swipe down, tap above it, or Back on Android. No X or Close.'},

  {id: 'settings', name: 'Settings', kind: 'drawer', address: '/settings',
    leadsTo: [{to: 'credits', by: 'Credits'}, {to: 'login', by: 'Go to menu screen, or Log out'}]},

  {id: 'construction', name: 'Build a base', kind: 'popup', leadsTo: [{to: 'base', by: 'Establish base here'}], out: 'Establish base here, or Maybe later.'},
  {id: 'event', name: 'Event', kind: 'popup', leadsTo: [], out: 'Close.'},

  {id: 'split-stack', name: 'Split a stack', kind: 'question', leadsTo: [], out: 'Split, Cancel, tap beside it, or Back on Android. All go to Character, not to the item.'},
  {id: 'are-you-sure', name: 'Are you sure?', kind: 'question', leadsTo: []},

  {id: 'battle-ending', name: 'How the battle ended', kind: 'takeover', leadsTo: [toMap('Journey onwards'), {to: 'death', by: 'by itself, if you died'}], out: 'Journey onwards, or Back. If you died, Death comes over it, and the button only shows if the server is slow to answer.'},
  {id: 'abandon-battle', name: 'Abandon battle?', kind: 'takeover',
    leadsTo: [{to: 'battle', by: 'Keep fighting, if you came from there'}, {to: 'ongoing-battle', by: 'Keep fighting, if you came from there'}, toMap('Abandon battle')],
    out: 'Its buttons. Back is the same as Keep fighting.'},
  {id: 'ongoing-battle', name: 'Ongoing battle', kind: 'takeover', leadsTo: [{to: 'battle', by: 'Continue'}, {to: 'abandon-battle', by: 'Abandon battle'}],
    byItself: 'When the game starts, or you log in, during a battle.'},
  {id: 'no-answer', name: 'No answer', kind: 'takeover', leadsTo: [{to: 'login', by: 'Log out'}],
    out: 'Try again goes on to the page you wanted. Or Log out.', byItself: 'When the server doesn\'t answer while the game starts.'},
  {id: 'death', name: 'Death', kind: 'takeover', leadsTo: [toMap('Respawn')], byItself: 'On any page, when you are dead. In a battle it waits until the story has been told. It closes everything else.'},
];
