# skinhub

**Give your apps a home screen.** Arrange a launchpad of live tiles, flip through short updates, and open the apps you use every day. Built with strict TypeScript and plain CSS.

[Try the interactive demo](https://idan-rubin.github.io/skinhub/) · [Create your first tile](#create-your-first-tile) · [Build a skin](https://github.com/idan-rubin/agentic-skins)

![Nine sample tiles including a mountain lake, a turntable, a potted plant and a sailboat at sunset](docs/images/desktop.png)

## Try it in a minute

1. Open **Orbit** to read its sample updates. Close it and choose **Edit**.
2. Pick **Mixtape**, choose **Wide**, then drag the tile to a new position. Neighboring tiles make room. Leave a gap if you like.
3. Choose **Done** and reload. Your layout stays in this browser. To start again, choose **Edit**, **Reset**, then **Done**.

The demo uses fictional content. It needs no account, API key, runtime package or external image service.

<table>
<tr>
<td width="76%" valign="top">
<img src="docs/images/editing.png" alt="Edit mode with Mixtape selected, the small, medium and wide picker, and empty grid slots below the board">
<br><br>
<strong>One grid, three sizes</strong><br>
Small tiles keep the artwork visible. On each flip, a medium square has an equal chance of turning sideways or vertically. Wide tiles flip vertically.
<br><br>
<strong>Move at your own pace</strong><br>
Pause the rotation whenever you like. Tiles stay still when you hover, focus, edit or request reduced motion. Open a sample tile to read all its highlights.
</td>
<td width="24%" valign="top">
<img src="docs/images/phone.png" alt="The same tiles folded into four columns on a phone">
</td>
</tr>
</table>

## Run locally

Use Node.js 24.12 or newer and npm.

```sh
git clone https://github.com/idan-rubin/skinhub.git
cd skinhub
npm ci --ignore-scripts
npm run dev
```

Open [the local preview](http://127.0.0.1:4173/skinhub/). Restart the command after editing source files. To host elsewhere, run `npm run build` and serve the contents of `dist/` from a static host.

## One launcher, two builds

Both builds use the same [tile renderer](scripts/launcher.ts), [live tile behavior](src/launcher.ts), [grid editor](src/layout.ts) and [stylesheet](src/deck.css).

| Build | Where the tiles come from | Where layout changes go |
| --- | --- | --- |
| GitHub Pages | Fictional examples from `src/skins.ts` | This browser |
| Signed-in launcher | The owner's catalog and highlights on an authenticated host | The owner's account, with a prompt for conflicting edits |

After each fresh highlight, a live tile has a 50% chance to show another distinct message if one is available. After three messages it always returns to the app face. Older information and action prompts get a single turn.

Use the eye button to switch between **Live tiles**, **Show details** and **Logos only**. With reduced motion, highlights remain readable without animation.

The [owner build guide](docs/owner.md) covers the private inputs and release process. The public checks exercise the worker with fictional data. GitHub Pages receives only the static build.

## Create your first tile

In [`src/skins.ts`](src/skins.ts), replace the entire Atlas entry, including its trailing comma, with the tile below. Change the URL to a public destination of your own.

```ts
{
  id: "reading",
  title: "Reading",
  art: "mountains",
  size: "wide",
  x: 0,
  y: 0,
  highlights: ["Next up · The Secret Garden", "Return to chapter four"],
  url: "https://example.org/"
},
```

Run `npm run check`, then restart `npm run dev`. Choose **Reading** to open the link in a new tab. Remove the `url` line if you prefer to show the highlights in a dialog.

| Field | How it works |
| --- | --- |
| `id` | Start with a lowercase letter. Use up to 40 lowercase letters, digits and hyphens. Keep the key unique and stable when renaming a tile. |
| `title` | The visible tile name. Short names fit best on phones. |
| `art` | Choose a motif from [the artwork list](src/config.ts). The drawings live in [`scripts/art.ts`](scripts/art.ts). |
| `size` | `small` occupies 1×1 cells, `medium` 2×2, and `wide` 4×2. |
| `x`, `y` | Zero-based position in the eight-column desktop grid. The phone layout folds to four columns. |
| `highlights` | Short strings rotated locally. An empty list keeps the face still. |
| `url` | An HTTPS destination opens in a new tab. Omit it to open a local detail view. |

Choose between one and 32 tiles. The build rejects overlapping positions, duplicate IDs and invalid destinations. If you change the set of IDs, the next visit uses the new defaults. To see new positions for existing IDs, reset the layout.

## Publish your own demo

1. Fork this repository. In your fork, enable Actions and [set the Pages source to GitHub Actions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).
2. Review the tile titles, links and highlights in `src/skins.ts`. Anyone who can view the site can read them. Use public examples only.
3. Run **Actions → Pages → Run workflow** on `main`, or push your changes to `main` in your fork. Open the site URL from the completed deployment.

The workflow runs the tests and checks the built files before uploading `dist/`. Relative asset paths support both a repository subdirectory and the root of a static host.

## Keyboard controls

| In Edit mode | Action |
| --- | --- |
| Tab | Focus a tile or control |
| Space or Enter | Select a tile, then choose another to move it there |
| Arrow keys | Move the focused tile one cell |
| 1, 2, 3 | Choose Small, Medium or Wide |
| Escape | Clear the selection or cancel editing |

## Use with Agentic Skins

[Agentic Skins](https://github.com/idan-rubin/agentic-skins) helps you build a companion app for one project. Use skinhub to launch several of them from one screen. Each app keeps its own sign-in and records.

**Everything in a public build is visible to visitors.** Keep private links and personal updates behind an authenticated host. This static example saves positions, sizes and the pause preference in browser storage. It has no account sync, data feed or analytics.

## Contribute

Run `npm run check` for the source rules, TypeScript checks, tests and production build. See the [contributor guide](CONTRIBUTING.md) and [security policy](SECURITY.md). Released under the [MIT license](LICENSE).
