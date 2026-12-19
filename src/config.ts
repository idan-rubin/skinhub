import { maxTiles, validLayout, type Layout, type Tile } from "./grid.ts";

export const artwork = [
  "mountains",
  "record",
  "plant",
  "mail",
  "clock",
  "camera",
  "moon",
  "planet",
  "sail",
] as const;
export type Skin = Tile & {
  title: string;
  art: (typeof artwork)[number];
  highlights: readonly string[];
  /** Omit to show a built-in preview. Supply a public HTTPS URL to open an app. */
  url?: string;
};

export function layoutFor(skins: readonly Skin[]): Layout {
  const ids = skins.map((s) => s.id);
  if (!ids.length || ids.length > maxTiles || new Set(ids).size !== ids.length)
    throw Error(`Choose 1–${maxTiles} unique tile IDs`);
  for (const skin of skins) {
    if (
      !/^[a-z][a-z0-9-]{0,39}$/.test(skin.id) ||
      !artwork.includes(skin.art) ||
      !skin.title.trim()
    )
      throw Error("Invalid tile definition");
    if (
      !skin.highlights.every(
        (line) => typeof line === "string" && line.trim().length > 0,
      )
    )
      throw Error("Highlights must contain text");
    if (skin.url !== undefined) {
      const target = new URL(skin.url);
      if (
        target.protocol !== "https:" ||
        target.username ||
        target.password ||
        !/^https:\/\//i.test(skin.url)
      )
        throw Error("Use a public HTTPS URL without credentials");
    }
  }
  const layout: Layout = {
    cols: 8,
    tiles: skins.map(({ id, x, y, size }) => ({ id, x, y, size })),
  };
  if (!validLayout(layout, ids))
    throw Error("Tiles must fit the grid without overlap");
  return layout;
}
export function flipSideways(square: boolean, random = Math.random) {
  return square && random() < 0.5;
}
