# Storybook changelog

What changes in the components, their stories and the design rules. The newest first. The game itself is not in here.

## 2026-12-27

- **Added** Storybook, with the first stories: buttons, HP bar, item icon, loot list, item sheet, split stack and recovery actions.
- **Added** Button (`<button appButton>`), one shared look for every button. No game screen uses it yet. Its stories show it next to the game's real screens, as on Android and on iPhone.
- **Added** a draft of the design rules, and accessibility hints that never hold anything up.
- **Changed** the loot list story to say why repeated items are not stacked.
- **Fixed** stories that stayed empty when their data arrived late: Storybook now has Zone change detection, like the app.
