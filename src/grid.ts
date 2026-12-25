// One unit is the smallest tile. Layouts store only IDs, sizes and cell positions.
export const sizes = { small: [1, 1], medium: [2, 2], wide: [4, 2] } as const;
export const maxTiles = 32;
// Each two-row tile can block three possible starts for the next one
// (one above, aligned, one below). Leave room even on a fragmented phone grid.
export const gridRows = 3 * maxTiles;
export type Size = keyof typeof sizes;
export type Rect = { size: Size; x: number; y: number };
export type Tile = Rect & { id: string; pinned?: boolean };
export type Layout = { cols: 4 | 8; tiles: Tile[] };
export const byPosition = (a: Rect, b: Rect) => a.y - b.y || a.x - b.x;
export const width = (t: Rect) => sizes[t.size][0],
  height = (t: Rect) => sizes[t.size][1];
export const area = (t: Rect) => width(t) * height(t);
export const bottom = (tiles: Tile[]) =>
  Math.max(0, ...tiles.map((t) => t.y + height(t)));
const sameIds = (list: unknown[], ids: readonly string[]) =>
  list.length === ids.length && ids.every((id) => list.includes(id));
export const clamp = (n: number, max: number) => Math.min(max, Math.max(0, n));
export const overlaps = (a: Rect, b: Rect) =>
  a.x < b.x + width(b) &&
  b.x < a.x + width(a) &&
  a.y < b.y + height(b) &&
  b.y < a.y + height(a);

export function validLayout(
  data: unknown,
  ids: readonly string[],
): data is Layout {
  if (
    !data ||
    typeof data !== "object" ||
    !("cols" in data) ||
    !("tiles" in data)
  )
    return false;
  const { cols, tiles } = data;
  if (
    (cols !== 4 && cols !== 8) ||
    !Array.isArray(tiles) ||
    tiles.length !== ids.length
  )
    return false;
  if (
    !tiles.every(
      (t) =>
        t &&
        typeof t.size === "string" &&
        Object.hasOwn(sizes, t.size) &&
        (t.pinned === undefined || typeof t.pinned === "boolean") &&
        Number.isInteger(t.x) &&
        t.x >= 0 &&
        t.x + width(t) <= cols &&
        Number.isInteger(t.y) &&
        t.y >= 0 &&
        t.y + height(t) <= gridRows,
    )
  )
    return false;
  return (
    sameIds(
      tiles.map((t) => t.id),
      ids,
    ) &&
    tiles.every(
      (t, i) => !tiles.slice(0, i).some((other) => overlaps(t, other)),
    )
  );
}

// Strip any extra properties before persisting and give equivalent layouts one ordering.
export function canonical(layout: Layout): Layout {
  return {
    cols: layout.cols,
    tiles: layout.tiles
      .map(({ id, x, y, size, pinned }) => ({
        id,
        x,
        y,
        size,
        ...(pinned && { pinned }),
      }))
      .sort(byPosition),
  };
}
