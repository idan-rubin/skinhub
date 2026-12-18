import {
  byPosition,
  sameIds,
  validLayout,
  type Layout,
  type Tile,
} from "../src/grid.ts";
import { profile } from "./profile.ts";

// Preserve layouts saved by the original band-based editor.
const original = {
  bands: [
    [profile.theater],
    [profile.route, profile.community],
    [profile.city, "small"],
  ],
  small: [profile.calendar, profile.trend, "template", "links"],
};
export function isBands(old: unknown): old is typeof original {
  if (!old || typeof old !== "object" || !("bands" in old) || !("small" in old))
    return false;
  return (
    Array.isArray(old.bands) &&
    old.bands.length === 3 &&
    Array.isArray(old.small) &&
    old.bands.every(
      (row) =>
        Array.isArray(row) &&
        row.length === (row.includes(profile.theater) ? 1 : 2),
    ) &&
    sameIds(old.bands.flat(), original.bands.flat()) &&
    sameIds(old.small, original.small)
  );
}
export function fromBands(cols: 4 | 8, old?: unknown): Layout {
  const { bands, small } = isBands(old) ? old : original;
  const tiles: Tile[] = [];
  bands.forEach((band, i) =>
    band.forEach((id, j) => {
      const x = cols === 8 && i === 2 ? 4 + j * 2 : j * 2;
      const y = cols === 8 && i === 2 ? 0 : i * 2;
      if (id === "small") {
        small.forEach((item, k) =>
          tiles.push({
            id: item,
            size: "small",
            x: x + (k % 2),
            y: y + Math.floor(k / 2),
          }),
        );
      } else
        tiles.push({
          id,
          x,
          y,
          size: id === profile.theater ? "wide" : "medium",
        });
    }),
  );
  return { cols, tiles: tiles.sort(byPosition) };
}

const ids = fromBands(4).tiles.map((t) => t.id);
export function validBoard(value: unknown): value is Layout {
  return validLayout(value, ids);
}
