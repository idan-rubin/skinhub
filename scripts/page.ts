import { el } from "./element.ts";
import { graphic } from "./art.ts";
import { layoutFor } from "../src/config.ts";
import { skins } from "../src/skins.ts";
import { launcher, tile } from "./launcher.ts";

export function page(data = skins) {
  layoutFor(data);
  return launcher({
    head: [
      el("meta", {
        "http-equiv": "Content-Security-Policy",
        content:
          "default-src 'none'; style-src 'self'; img-src 'self'; script-src 'self'; base-uri 'none'; form-action 'none'; object-src 'none'",
      }),
      el("title", {}, "skinhub · Live tiles"),
      el("script", { type: "module", src: "./app.js" }),
    ],
    tiles: data.map((s) =>
      tile({ ...s, theme: s.art, emblem: graphic(s.art) }),
    ),
    footer: [
      el("span", {}, "Sample tiles · Layout saved in this browser"),
      el(
        "a",
        { href: "https://github.com/idan-rubin/skinhub", rel: "noreferrer" },
        "View on GitHub",
      ),
    ],
    dialog: el(
      "dialog",
      { "aria-labelledby": "title" },
      el("div", { class: "art" }),
      el("h2", { id: "title" }),
      el("ul", {}),
      el("button", { type: "button", id: "close" }, "Close"),
    ),
  });
}
