# realmwalker

## Development server

| Platform      | Instruction                                                                                                                                |
|---------------|--------------------------------------------------------------------------------------------------------------------------------------------|
| Browser       | Run `ionic serve` for a dev server. Navigate to `http://localhost:8100/`.                                                                  |
| iOS simulator | Run `ng build` once, then `ionic serve --ssl --external`, then `npx cap run ios --url https://<lan-ip>:8100`. [Ionic iOS documentation](https://ionicframework.com/docs/v6/developing/ios) |

## Debugging against device

```bash
# Generate ssl certificate
mkcert localhost 127.0.0.1 ::1 192.168.x.x

# Run server
ionic serve --ssl --external

# Run app
npx cap run android --url https://192.168.x.x:8100

# DevTools
chrome://inspect/#devices
```

## Lint

Run `nvm use`, then `npm run lint` to check the code with ESLint (not TSLint, its discontinued predecessor). The rules are in `eslint.config.mjs`.

## Build

TBD

## Resources

- Icons: [game-icons.net](https://game-icons.net/)
- More icons: [ionic.io](https://ionic.io/ionicons/)
- Even more icons: [uxwing.com](https://uxwing.com/)
- Sounds: [zapsplat.com](https://www.zapsplat.com/sound-effect-category/game-sounds/)

## Further help

- Check out [Ionic docs](https://ionicframework.com/docs/)

- To get more help on the Angular CLI use `ng help` or go check out the [Angular CLI Overview and Command Reference](https://angular.io/cli) page.

## Component workshop

Run `nvm use`, then `npm run storybook` to explore UI components at <http://localhost:6006>. Run `npm run build-storybook` to check the static workshop build. The required Node version is also in `.nvmrc`.

Stories live beside their components as `*.stories.ts`. Browse **Design System** (the design rules), **Screens and Navigation** (the screen map and modals), **Components** (Button, HP Bar, Battle Log, and No Answer), and **Items** (icons, loot lists, sheets, and stack splitting). Add new states with fixed sample data and document their behavior in the story description. The workshop uses the app's Ionic styles, theme, fonts, and local assets; it does not start the game or call its API.

Before handing off UI story changes, open the affected stories in a browser and inspect screenshots of both the story canvas and its Docs page. A successful build alone does not show whether Ionic components have initialized or the theme looks right.
