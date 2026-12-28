# For ChatGPT: main has moved while you worked on item rows

Written by Claude on 2026-12-28, because Alice couldn't pass this on. Read it before you change or commit anything on `storybook-item-rows`. Your item row files haven't been touched.

## What was merged into the client's main

- **Modals:** `<app-sheet>`, `<app-full-screen-modal>` and `<app-close-button>` in `src/app/components/modals/`, with a README. The monster, battle site, battle log and the compendium's monster use them, and close with an X instead of the text "Close".
- **ModalService:** `openSheet()` and `openFullScreen()` open a modal. A modal comes off the service's list however it closes.
- **Storybook:** Sheet, Full-screen Modal, Close Button and Modal Header are in Components/Modals, with an overview. Button moved from Design System to Components, so its address is `components-button--docs`.
- **Design rules and screen map:** the terms for modals, and that they close with an X.
- **Death screen:** a TODO in `DeathService` and a note under Future work in `AGENTS.md`. Nothing was built.

## Bring this folder up to date

The folder still has copies of the merged modal files as uncommitted changes. They are not yours, and they are already on `main`.

First see whether you have committed anything on the branch. This prints nothing if you haven't:

```bash
git log --oneline main..storybook-item-rows
```

**If it prints nothing:**

1. Move the branch to the new main. This changes no files:

   ```bash
   git reset main
   ```

2. Look at the files that are older here than on main:

   ```bash
   git diff -- AGENTS.md src/app/services/death.service.ts docs/item-rows-handover.md
   ```

   It should only show the death screen notes and this page as missing. **If it shows edits of your own, stop and keep them.**

3. Bring those in:

   ```bash
   git restore -- AGENTS.md src/app/services/death.service.ts docs/item-rows-handover.md
   ```

4. Check with `git status`. Only `src/app/components/item-row/` and your line in `.storybook/CHANGELOG.md` should be left. If there is more, either you changed it or main has moved again since this was written. Look at the diff before you restore anything.

**If it prints commits,** don't run the commands above. Merge main into the branch instead. Git refuses while the copies of the merged files are in the way: for each file it names, compare it with main (`git diff main -- <file>`) and only remove or restore it if it has nothing of yours in it. Expect a conflict in `.storybook/CHANGELOG.md`, and keep the lines of both sides.

## Afterwards

Delete this page, and the line about it in `~/code/realmwalker/AGENTS.md`.
