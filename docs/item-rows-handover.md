# For ChatGPT: main has moved while you worked on item rows

Written by Claude on 2026-12-28, because Alice couldn't pass this on. Read it before you change or commit anything on `storybook-item-rows`. Your item row files haven't been touched.

## What was merged into the client's main

- **Modals:** `<app-sheet>`, `<app-full-screen-modal>` and `<app-close-button>` in `src/app/components/modals/`, with a README. The monster, battle site, battle log and the compendium's monster use them, and close with an X instead of the text "Close".
- **ModalService:** `openSheet()` and `openFullScreen()` open a modal. A modal comes off the service's list however it closes.
- **Storybook:** Sheet, Full-screen Modal, Close Button and Modal Header are in Components/Modals, with an overview. Button moved from Design System to Components, so its address is `components-button--docs`.
- **Design rules and screen map:** the terms for modals, and that they close with an X.
- **Linter:** ESLint 10 with typescript-eslint 8, which supports the repo's TypeScript. The same rules as before are now in `eslint.config.mjs` instead of `.eslintrc.json`. **New rule from Alice: `npm run lint` must pass before anything is merged into `main`.** See Working agreement in `AGENTS.md` for when to run it.
- **Two new lint rules:** `switch-exhaustiveness-check` wants every type in a `switch`, or a default. `no-floating-promises`: a promise must be awaited, have its error handled, or be marked with `void` when neither matters.
- **Renamed for the linter:** Item Sheet's output `toggle` is `toggleEquipped`, Split Stack's `cancel` is `cancelSplit`, and the attribute `[app-sound]` is `[appSound]`. An old name in a template no longer works: `[app-sound]` on an Ionic button gives an error or the wrong sound.
- **Component styles:** the size limits in `angular.json` are Angular's defaults.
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
   git diff --stat -- . ':!.storybook/CHANGELOG.md'
   ```

   It should only list the files in step 3. **If it lists others, or `git diff` shows edits of your own in these, stop and keep them.**

3. Bring those in:

   ```bash
   git restore -- AGENTS.md README.md angular.json docs/item-rows-handover.md eslint.config.mjs package.json package-lock.json src/zone-flags.ts src/app/components/item-sheet src/app/components/split-stack src/app/directives src/app/pages/battle/battle.page.html src/app/pages/home/character-modal src/app/pages/home/home.page.html src/app/pages/home/home.page.ts src/app/pages/home/home.page.spec.ts src/app/pages/home/location-modal/base-modal src/app/pages/home/location-modal/npc-modal src/app/pages/main-menu/main-menu-page.component.ts src/app/pages/settings/settings.page.html src/app/services/death.service.ts src/app/services/realmwalker-api-interceptor.service.ts src/app/app.component.ts src/app/components/events-toolbar src/app/components/map-marker src/app/models/realm-location.ts src/app/pages/compendium/monster-modal.component.ts
   ```

4. In `.storybook/CHANGELOG.md`, keep your line about Item Row and add main's line that starts with "**Renamed** two outputs". `git diff .storybook/CHANGELOG.md` should then show only your own line.

5. Delete the old linter config, which main no longer has. It shows up as a new file, and nothing reads it:

   ```bash
   rm .eslintrc.json
   ```

6. Check with `git status`. Only `src/app/components/item-row/` and your line in `.storybook/CHANGELOG.md` should be left. If there is more, either you changed it or main has moved again since this was written. Look at the diff before you restore anything.

7. Install the new packages, with Node 22. Then restart the servers on 8100 and 6006 if they run from this folder:

   ```bash
   nvm use 22 && npm install
   ```

8. Run `npm run lint`. Your item row files passed when Claude tried these steps in a copy of the folder on 2026-12-28.

**If it prints commits,** don't run the commands above. Merge main into the branch instead. Git refuses while the copies of the merged files are in the way: for each file it names, compare it with main (`git diff main -- <file>`) and only remove or restore it if it has nothing of yours in it. Expect a conflict in `.storybook/CHANGELOG.md`, and keep the lines of both sides.

## Afterwards

Delete this page, and the line about it in `~/code/realmwalker/AGENTS.md`.
