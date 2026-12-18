# Contributing to skinhub

Use Node.js 24.12 or newer. Fork the repository and create a topic branch. Keep changes focused and write the app and build scripts in strict TypeScript, with plain CSS for styling. The build generates browser HTML and JavaScript.

```sh
npm ci --ignore-scripts
npm run check
npm audit --audit-level=moderate
npm run dev
```

## Find the right file

- Edit [the sample skins](src/skins.ts) to change tiles.
- Extend [the artwork](scripts/art.ts) and [allowed motifs](src/config.ts) together.
- [Grid validation](src/grid.ts) and [editor logic](src/layout.ts) handle saved positions, resizing and responsive folding.
- [The launcher](src/launcher.ts) controls live turns and motion preferences. [The demo](src/app.ts) supplies local previews and browser storage. [The stylesheet](src/deck.css) draws the glass surfaces and edit guides.
- [The asset list](scripts/assets.ts) controls what goes into `dist/`. Keep generated files out of Git. The [Pages check](scripts/check-pages.ts) verifies the build before deployment.
- [The owner build](docs/owner.md) uses the same launcher with [account sync](worker/sync.ts). Exercise this path with the bundled test fixtures. Keep all real owner inputs outside the repository.

## Before opening a pull request

Test keyboard navigation, touch-sized layouts, reduced motion and a reload after editing. Check both sides of the 800px breakpoint. Add regression tests for behavior changes. Use fictional examples and take screenshots in a clean browser profile. Keep the upstream demo self-contained. Forks can configure HTTPS destinations. Include the commands you ran and the user-visible effect in your PR.

Use [private reporting](SECURITY.md) for security concerns.
