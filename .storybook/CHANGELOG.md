# Storybook changelog

What changes in the components, their stories and the design rules. The newest first. The game itself is not in here.

## 2026-12-28

- **Added** Screen Map: every screen of the game, what kind it is, and the ways in, out and between them.
- **Changed** the game: its screens use Button now, full, compact and icon ones. Only the menu bar and the round buttons on the map, the moves, the top row and "Tap to skip ahead" in a battle, and the text "Close" in some headers are still something else.
- **Added** one space between full buttons below one another: 8px, set by Button itself. It was anything from 4 to 14px, depending on the screen.
- **Added** a light gray secondary button for phones in light mode, where it looked like the main one. Screens that are always dark keep the white and dark gray buttons.
- **Changed** Button: a full button has no margin of its own, so it is as wide as what is above it.
- **Changed** the Button stories: "Today and new" is now "In the game", with the game's real screens. There is no old button left to compare with.
- **Changed** No Answer: Try again and Log out are the shared Button.
- **Added** a tentative rule for red buttons, and that Storybook documents components, not every use of them.
- **Fixed** Button: only the button itself takes presses, not the space a screen gives it. Its spinner replaces its icon, and `seeThrough` leaves an icon button without a background.
- **Fixed** the HP Bar stories, which were always full, and the empty docs page of No Answer.
- **Changed** the Button stories: each compared screen is there once, whole, as today and with the new buttons.
- **Added** `kind="realmwalker-brand"` to Button, for play and fight: Play now and Battle. `destructive` is for deleting something, and looks the same for now.
- **Changed** Log out in the login story to dark gray.
- **Added** buttons with an icon, icon-only buttons and pressed buttons to Button's Every State.
- **Removed** the pages Ionic Buttons and Battle Ending Actions, which showed the same buttons as the Button stories. Recovery Actions is now Components/No Answer.
- **Added** the inventory list's Equip button to the Button stories: a filled "✔ Equipped" for what you wear, as before the inventory rework. The design rules name it as an exception.

## 2026-12-27

- **Added** Storybook, with the first stories: buttons, HP bar, item icon, loot list, item sheet, split stack and recovery actions.
- **Added** Button (`<app-button>`), one shared look for every button: sizes, margins and letters as on Android today, on every phone, with thin gray borders, dark gray secondary buttons and 6px corners. No game screen uses it yet. Its stories show it next to the game's real screens.
- **Added** `seeThrough` to Button, for buttons on a picture. No game screen uses it yet.
- **Added** a draft of the design rules, and accessibility hints that never hold anything up.
- **Changed** the loot list story to say why repeated items are not stacked.
- **Fixed** stories that stayed empty when their data arrived late: Storybook now has Zone change detection, like the app.
- **Fixed** long stories and docs pages that could not be scrolled.
