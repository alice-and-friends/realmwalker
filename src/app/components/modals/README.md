# Modals

A **modal** opens on top of the screen you are on and has to be closed to get back. There are two components for it:

- **Sheet** (`<app-sheet>`): slides up over part of the map and can be dragged.
- **Full-screen modal** (`<app-full-screen-modal>`): covers everything.

Both have a bar with a title and `<app-close-button>`, the X with its screen reader label built in. How to use them is in Storybook, under Components, Modals. The terms are in the design rules there.

## Why they share one template

`modal.html` and `modal.scss` belong to both components. What they share is the bar and the space below it, and a change to those should reach both.

**One or two differences are fine here.** That means an `if`, a flag or a class for only one of them. At the third, it's probably time to split (the rule of three): move the bar into a small component of its own, and give each modal its own template around it. This is a rule of thumb, not an absolute.

## Opening and closing

Open and close modals through `ModalService` (`src/app/services/modal.service.ts`). It keeps a list of the modals that were opened, so that any screen can close them:

- `openSheet(options)` opens a component as a sheet. It should have `<app-sheet>` in it, but the ley line still has a header of its own. `<app-sheet>` doesn't make itself a sheet. Ionic does, from the breakpoints that this function adds. Without them it would open full screen, and no error would say so.
- `openFullScreen(options)` opens a component as a full-screen modal. The battle log and the compendium's monster have `<app-full-screen-modal>` in it, the others still a header of their own.
- `new(options)` is for anything else, such as the settings drawer. Call `present()` on it yourself.
- `dismiss()` closes the latest one. It takes a function to run afterwards, such as going to the battle.
- `dismissAll()` closes all of them.

Good to know:

- **It doesn't remember the way back.** "Change equipment" closes the monster and opens Character with a `dismissCallback`, which opens the monster again. `home.page.ts` does that, and only the X in Character runs it.
- **A modal comes off the list however it closes:** also when it is swiped away, or closed by a tap on the map or Back on Android.
- **The death dialog isn't in it,** on purpose: whoever closes the latest modal must not close that one.

**A full-width button may close a modal too,** when closing is the primary action there, such as "Journey onwards" at a runestone (Alice, 2026-12-28).

## Doesn't follow the rules yet

To be revisited later (Alice, 2026-12-28). Until then, leave these as they are and don't copy them:

- **The item sheet** in the inventory has no X.
- **The event popup,** such as "Night time", has a full-width "Close" button and no X.
