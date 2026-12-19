import { installEditor } from "./layout.ts";
import { skins } from "./skins.ts";
import { layoutFor, flipSideways } from "./config.ts";
const deck = document.querySelector<HTMLElement>(".deck")!;
const dialog = document.querySelector("dialog")!;
const motion = document.querySelector<HTMLButtonElement>("#motion")!;
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const storageKey = "skinhub:" + location.pathname;
let editing = false,
  paused = false,
  turn = 0;
try {
  paused = localStorage.getItem(storageKey + ":paused") === "true";
} catch {}
const tiles = Array.from(deck.querySelectorAll<HTMLElement>(".tile")).map(
  (tile, index) => ({
    tile,
    skin: skins[index],
    offset: 0,
    highlight: tile.querySelector<HTMLElement>(".highlight")!,
  }),
);
// Keep the hit area fixed. Only the pane, light and emblem follow the pointer.

let trackingTile: HTMLElement | null = null,
  pendingFrame = 0;
function releaseTile() {
  cancelAnimationFrame(pendingFrame);
  if (!trackingTile) return;
  trackingTile.classList.remove("tracking");
  for (const name of ["pitch", "yaw", "mx", "my", "dx", "dy"])
    trackingTile.style.removeProperty("--" + name);
  trackingTile = null;
}
deck.addEventListener("pointermove", (event) => {
  const tile = (event.target as Element).closest<HTMLElement>(".tile");
  if (tile !== trackingTile) releaseTile();
  if (
    !tile ||
    event.pointerType !== "mouse" ||
    editing ||
    paused ||
    reduce.matches ||
    tile.classList.contains("show-peek")
  )
    return;
  trackingTile = tile;
  cancelAnimationFrame(pendingFrame);
  pendingFrame = requestAnimationFrame(() => {
    const box = tile.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width - 0.5;
    const y = (event.clientY - box.top) / box.height - 0.5;
    const depth = tile.classList.contains("wide") ? 6 : 10;
    tile.style.setProperty("--pitch", -y * 10 + "deg");
    tile.style.setProperty("--yaw", x * depth + "deg");
    tile.style.setProperty("--mx", 50 + x * 100 + "%");
    tile.style.setProperty("--my", 50 + y * 100 + "%");
    tile.style.setProperty("--dx", x * 7 + "px");
    tile.style.setProperty("--dy", y * 7 + "px");
    tile.classList.add("tracking");
  });
});
deck.addEventListener("pointerleave", releaseTile);
deck.addEventListener("pointercancel", releaseTile);
window.addEventListener("blur", releaseTile);

let next: ReturnType<typeof setTimeout> | undefined;
function cycle() {
  const candidates = tiles.filter(
    ({ tile, skin }) =>
      !tile.classList.contains("small") && skin.highlights.length,
  );
  if (!candidates.length) return;
  const item = candidates[turn++ % candidates.length];
  const { tile, skin, highlight } = item;
  if (tile.matches(":hover,:focus-within")) {
    next = setTimeout(cycle, 1800);
    return;
  }
  highlight.textContent =
    skin.highlights[item.offset++ % skin.highlights.length];
  tile.classList.toggle(
    "sideways",
    flipSideways(tile.classList.contains("medium")),
  );
  tile.classList.add("show-peek");
  next = setTimeout(() => {
    tile.classList.remove("show-peek");
    next = setTimeout(cycle, 1600);
  }, 4400);
}
function sync() {
  releaseTile();
  clearTimeout(next);
  const quiet =
    paused || editing || reduce.matches || document.hidden || dialog.open;
  document.documentElement.classList.toggle("motion-off", quiet);
  for (const { tile } of tiles) tile.classList.remove("show-peek");
  const label = paused ? "Play tiles" : "Pause tiles";
  motion.hidden = editing || reduce.matches;
  motion.setAttribute("aria-label", label);
  motion.querySelector("span")!.textContent = label;
  if (!quiet) next = setTimeout(cycle, 3200);
}
for (const { tile, skin } of tiles) {
  if (skin.url) continue;
  tile.addEventListener("click", () => {
    if (editing) return;
    dialog.querySelector("h2")!.textContent = skin.title;
    const art = dialog.querySelector<HTMLElement>(".art")!;
    art.className = "art " + skin.art;
    art.replaceChildren(tile.querySelector("svg")!.cloneNode(true));
    dialog.querySelector("ul")!.replaceChildren(
      ...skin.highlights.map((text) => {
        const li = document.createElement("li");
        li.textContent = text;
        return li;
      }),
    );
    dialog.showModal();
    sync();
  });
}
dialog.querySelector("button")!.addEventListener("click", () => dialog.close());
dialog.addEventListener("close", sync);
motion.addEventListener("click", () => {
  paused = !paused;
  try {
    localStorage.setItem(storageKey + ":paused", String(paused));
  } catch {}
  sync();
});
document.addEventListener("visibilitychange", sync);
reduce.addEventListener("change", sync);
installEditor(
  deck,
  layoutFor(skins),
  storageKey,
  (active) => {
    editing = active;
    sync();
  },
  () => paused || reduce.matches,
);
sync();
