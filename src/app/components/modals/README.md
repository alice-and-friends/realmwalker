# Modals

A **modal** opens on top of the screen you are on and has to be closed to get back. There are two components for it:

- **Sheet** (`<app-sheet>`): slides up over part of the map and can be dragged.
- **Full-screen modal** (`<app-full-screen-modal>`): covers everything.

Both have a bar with a title and `<app-close-button>`, the X with its screen reader label built in. How to use them is in Storybook, under Components, Modals. The terms are in the design rules there.

## Why they share one template

`modal.html` and `modal.scss` belong to both components. What they share is the bar and the space below it, and a change to those should reach both.

**One or two differences are fine here.** That means an `if`, a flag or a class for only one of them. At the third, it's probably time to split (the rule of three): move the bar into a small component of its own, and give each modal its own template around it. This is a rule of thumb, not an absolute.

## Opening a sheet

`<app-sheet>` doesn't make itself a sheet. Ionic does, from the options the modal is opened with, so pass `SHEET_OPTIONS` (in `sheet.component.ts`) every time. Without them it opens full screen, and no error says so.

Planned, not built: `ModalService` gets one function that opens a sheet and one that opens a full-screen modal, so that the options can't be forgotten.

## ModalService

Open and close modals through `ModalService` (`src/app/services/modal.service.ts`). It keeps a list of the modals that were opened, so that any screen can close them:

- `new(options)` creates a modal and adds it to the list. Call `present()` on it yourself.
- `dismiss()` closes the latest one. It takes a function to run afterwards, such as going to the battle.
- `dismissAll()` closes all of them.

Good to know:

- **It doesn't remember the way back.** "Change equipment" closes the monster and opens Character with a `dismissCallback`, which opens the monster again. `home.page.ts` does that, and only the X in Character runs it.
- **The list can hold modals that are already closed.** One that is swiped away, or closed by a tap on the map or Back on Android, stays on it.
- **The death dialog isn't in it,** on purpose: whoever closes the latest modal must not close that one.
