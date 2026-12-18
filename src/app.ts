import { mount } from "./launcher.ts";
import { skins } from "./skins.ts";
import { layoutFor } from "./config.ts";
import { canonical, validLayout } from "./grid.ts";

const key = "skinhub:" + location.pathname;
const defaults = layoutFor(skins);
const catalog = new Map(skins.map((skin) => [skin.id, skin]));

mount({
  defaults: () => defaults,
  pauseKey: key + ":paused",
  viewKey: key + ":view",
  initial: skins.map(({ id, highlights }) => ({
    id,
    messages: [...highlights],
    state: "ok",
  })),
  storage({ fallback, notice, status }) {
    let initial = fallback;
    try {
      const local: unknown = JSON.parse(localStorage.getItem(key) ?? "null");
      if (validLayout(local, [...catalog.keys()])) initial = canonical(local);
    } catch {
      // A sandboxed browser can still edit the current tab.
    }
    return {
      initial,
      save(layout) {
        try {
          localStorage.setItem(key, JSON.stringify(canonical(layout)));
          status.textContent = "";
          notice.textContent = "Layout saved in this browser.";
        } catch {
          status.textContent =
            "Storage is unavailable. Your layout will last until you reload.";
        }
      },
    };
  },
  preview(tile, dialog) {
    const skin = catalog.get(tile.dataset.skin!)!;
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
  },
});
