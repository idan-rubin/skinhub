# skinhub

**Give your apps a home screen.** Arrange a launchpad of live tiles, flip through short updates, and open the apps you use every day. Built with strict TypeScript and plain CSS.

[Try the interactive demo](https://idan-rubin.github.io/skinhub/) · [Create your first tile](#create-your-first-tile) · [Build a skin](https://github.com/idan-rubin/agentic-skins)

![Nina’s skinhub. Restaurants suggests dumplings five minutes from the pool. Today reminds her to sign Lucy’s permission slip by 6 pm.](docs/images/personal.png)

*It’s Friday in Astoria. Nina has a daughter at swim class, a permission slip to sign and a soundcheck at seven.*

## Try it in a minute

1. Open **Restaurants** in the [demo](https://idan-rubin.github.io/skinhub/) and choose **Lucy ate it**. Close the tile. Now it remembers which dumplings Lucy ate.
2. Open **Today** and choose **Slip signed**. The reminder gives way to the time Nina needs to leave for soundcheck. Tap either action again to undo it.
3. Choose **Edit**, select **Band**, then choose **Pin update** to keep the soundcheck reminder in view. Drag the tile or change its size. Choose **Done** and reload.

The people and updates are fictional. Your choices stay in this browser. **Edit → Reset → Done** restores the original layout and pinned faces. The two sample actions keep their own state.

<table>
<tr>
<td width="73%" valign="top">
<img src="docs/images/editing.png" alt="Today selected in Edit mode with Pin update enabled and three tile sizes to choose from">
<br><br>
<strong>One grid, three sizes</strong><br>
Small tiles show artwork. Medium and wide tiles can show an update all the time or flip between artwork and updates.
<br><br>
<strong>Move at your own pace</strong><br>
Pause the rotation or use your device’s reduced motion setting. Pinned updates stay visible either way. Open a tile to read its full list.
</td>
<td width="27%" valign="top">
<img src="docs/images/phone.png" alt="On a phone, Restaurants and Today sit together just below Room 4">
</td>
</tr>
</table>

## A love letter to Zune

On Zune, even the type had rhythm. An artist’s name could glide past the edge of the screen and make a pocket-sized player feel bigger than it was. It felt avant-garde then. It still does.

Thank you to [Eric Braff](https://vimeo.com/user52657022) for bringing those words to life through motion, to [Jeff Fong](https://blogs.windows.com/windowsexperience/2012/05/16/windows-phone-designer-is-named-one-of-countrys-most-creative/) for leading the design of the Zune HD interface, and to [Bill Flora](https://dub.uw.edu/seminars/2023-06-28.html) for helping shape Zune’s visual language. From our lowercase name to the gentle turn of a tile, skinhub is a tribute to [the whole Zune design team](https://www.chicagoathenaeum.org/assets/GDA2016_B/GOOD_DESIGN_2010_winners_list.pdf#page=2).

[See the early menus and motion studies](https://davidvkimball.com/posts/everything-we-know-about-microsofts-metro-design-language#zune-where-it-started-to-look-like-metro) · [Explore the player and desktop app](https://www.heysroons.com/projects/zune-music-player)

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

In [`src/skins.ts`](src/skins.ts), replace the entire Kindergarten entry, including its trailing comma, with the tile below. Change the URL to a public destination of your own.

```ts
{
  id: "reading",
  title: "Reading",
  art: "book",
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
| `art` | Choose a motif from [the artwork list](src/config.ts). The [artwork renderer](scripts/art.ts) includes [paper icons](scripts/symbols.ts) and [wide banners](scripts/banners.ts). |
| `size` | `small` occupies 1×1 cells, `medium` 2×2, and `wide` 4×2. |
| `x`, `y` | Zero-based position in the eight-column desktop grid. The phone layout folds to four columns. |
| `highlights` | Short strings rotated locally. An empty list keeps the face still. |
| `pinned` | Set to `true` to keep the first highlight visible at medium and wide sizes. |
| `toggle` | On a tile without a URL, use `{ label: "Done", highlight: "Next chapter" }` to replace the first update while the action is checked. |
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

**Everything in a public build is visible to visitors.** Keep private links and personal updates behind an authenticated host. This static example saves positions, sizes, pinned faces, preview actions and the pause preference in browser storage. It has no account sync, data feed or analytics.

## Contribute

Run `npm run check` for the source rules, TypeScript checks, tests and production build. See the [contributor guide](CONTRIBUTING.md) and [security policy](SECURITY.md). Released under the [MIT license](LICENSE).
