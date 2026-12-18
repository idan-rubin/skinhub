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
Small tiles keep the artwork visible. Medium squares turn sideways or vertically. Wide tiles flip vertically. Both faces return along the same axis.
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

## Create your first tile

Replace the Atlas entry in [`src/skins.ts`](src/skins.ts) with this example. Swap the URL for a public destination of your own.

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
}
```

| Field | How it works |
| --- | --- |
| `id` | A stable, unique lowercase key. The layout follows this key when a title changes. |
| `title` | The visible tile name. Short names fit best on phones. |
| `art` | Choose a motif from [the artwork list](src/config.ts). The drawings live in [`scripts/art.ts`](scripts/art.ts). |
| `size` | `small` occupies 1×1 cells, `medium` 2×2, and `wide` 4×2. |
| `x`, `y` | Zero-based position in the eight-column desktop grid. The phone layout folds to four columns. |
| `highlights` | Short strings rotated locally. An empty list keeps the face still. |
| `url` | An HTTPS destination opens in a new tab. Omit it to open a local detail view. |

Choose between one and 32 tiles. The build rejects overlapping positions, duplicate IDs and invalid destinations. If you change the set of IDs, the next visit uses the new defaults. To see new positions for existing IDs, reset the layout.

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
