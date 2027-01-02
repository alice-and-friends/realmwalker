# Storybook changelog

What changes in the components, their stories and the design rules. The newest first. The game itself is not in here.

## 2027-01-02

- **Changed** bleeding to a physical damage type, in Damage Types and Conditions as in the game.
- **Added** Damage Types and Conditions to the Design System: the rules for their icons and colors, every type and condition everywhere the game shows them, and the gaps.
- **Fixed** the HP Bar stories: bleeding has its red, and it is bleeding that stops healing, not poison.
- **Added** Floating Modal: a framed box at the bottom or in the middle, with rules for its heading, buttons and ways out. The game doesn't use it yet.
- **Added** the X to the item sheet and the event popup. Close Button has a story for them, "Without a bar".
- **Changed** the design rule on closing: every modal has the X, also next to a big Close button.

## 2026-12-31

- **Changed** the sample items to the game's new item types: a weapon is a "melee weapon" or a "ranged weapon" in Loot List and Item Sheet.

## 2026-12-30

- **Changed** Battle Log: each turn starts with what the player does, "You use Attack."
- **Added** Battle Log: its new wording, in the style of the old narrator, in a fight against one snake, with two players against two snakes from three points of view, against two different monsters, and when you die.
- **Changed** the templates of the components and of Button's story to Angular's new `@if` and `@for`. They look and work the same.
- **Renamed** in the code only: the monster's modal is `MonsterSpawnModalComponent` now, and the stories follow. Nothing looks different.

## 2026-12-29

- **Moved** Screen Map and the Modals folder into the new Screens and Navigation category in Storybook, with Screen Map first.

## 2026-12-28

- **Renamed** two outputs that had the names of DOM events, which the linter doesn't allow: Item Sheet's `toggle` is now `toggleEquipped`, and Split Stack's `cancel` is `cancelSplit`. They look and work the same.
- **Added** a Modals folder with an overview: Sheet and Full-screen Modal, which share the bar with the title and the X, Close Button with its label for screen readers built in, and Modal Header, which was in the game already.
- **Added** what a modal, sheet, full-screen modal and drawer are to the design rules, and that they close with an X and not the word "Close". The screen map uses the same words.
- **Changed** the game: monster, battle site, battle log and the compendium's monster use Sheet and Full-screen Modal, and close with the X. The stories and the screen map show that.
- **Moved** Button from Design System to Components.
- **Added** Screen Map: every screen of the game, what kind it is, and the ways in, out and between them.
- **Changed** the game: its screens use Button now, full, compact and icon ones. Only the menu bar and the round buttons on the map, the moves, the top row and "Tap to skip ahead" in a battle, and the text "Close" in some headers are still something else.
- **Added** one space between full buttons below one another: 8px, set by Button itself. It was anything from 4 to 14px, depending on the screen.
- **Added** a light gray secondary button for phones in light mode, where it looked like the main one. Screens that are always dark keep the white and dark gray buttons.
- **Changed** Button: a full button has no margin of its own, so it is as wide as what is above it.
- **Changed** the Button stories: they show the shared button on the game's real screens. The comparisons with the old buttons are gone. Two of those screens still have the old text "Close", as in the game.
- **Changed** No Answer: Try again and Log out are the shared Button.
- **Added** a tentative rule for red buttons, and that Storybook documents components, not every use of them.
- **Fixed** Button: only the button itself takes presses, not the space a screen gives it. Its spinner replaces its icon, and `seeThrough` leaves an icon button without a background.
- **Fixed** the HP Bar stories, which were always full, and the empty docs page of No Answer.
- **Added** `kind="realmwalker-brand"` to Button, for play and fight: Play now and Battle. `destructive` is for deleting something, and looks the same for now.
- **Changed** Log out in the login story to dark gray.
- **Added** buttons with an icon, icon-only buttons and pressed buttons to Button's Every State.
- **Removed** the pages Ionic Buttons and Battle Ending Actions, which showed the same buttons as the Button stories. Recovery Actions is now Components/No Answer.
- **Added** the inventory list's Equip button to the Button stories: a filled "✔ Equipped" for what you wear, as before the inventory rework. The design rules name it as an exception.

## 2026-12-27

- **Added** Storybook, with the first stories: buttons, HP bar, item icon, loot list, item sheet, split stack and recovery actions.
- **Added** Button (`<app-button>`), one shared look for every button: sizes, margins and letters as on Android, on every phone, with thin gray borders, dark gray secondary buttons and 6px corners.
- **Added** `seeThrough` to Button, for buttons on a picture.
- **Added** a draft of the design rules, and accessibility hints that never hold anything up.
- **Changed** the loot list story to say why repeated items are not stacked.
- **Fixed** stories that stayed empty when their data arrived late: Storybook now has Zone change detection, like the app.
- **Fixed** long stories and docs pages that could not be scrolled.
