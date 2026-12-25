import {
  canonical,
  maxTiles,
  validLayout,
  type Layout,
  type Tile,
} from "./grid.ts";

export const artwork = [
  "fox",
  "nest",
  "ginkgo",
  "heart",
  "fish",
  "book",
  "bowl",
  "sunrise",
  "pick",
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
  /** A local preview action replaces the first highlight while checked. */
  toggle?: { label: string; highlight: string };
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
    if ((skin.pinned || skin.toggle) && !skin.highlights.length)
      throw Error("Pinned updates and actions need a highlight");
    if (
      skin.toggle &&
      (skin.url || !skin.toggle.label.trim() || !skin.toggle.highlight.trim())
    )
      throw Error(
        "Provide a label and an updated highlight for a preview tile",
      );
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
  const layout: Layout = { cols: 8, tiles: [...skins] };
  if (!validLayout(layout, ids))
    throw Error("Tiles must fit the grid without overlap");
  return canonical(layout);
}
export function firstHighlight(skin: Skin, checked: boolean) {
  return checked && skin.toggle
    ? skin.toggle.highlight
    : (skin.highlights[0] ?? "");
}
export function flipSideways(square: boolean, random = Math.random) {
  return square && random() < 0.5;
}
