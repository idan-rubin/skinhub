import { el, render } from "./element.ts";
import { graphic } from "./art.ts";
import { symbolPaints } from "./symbols.ts";
import { firstHighlight, layoutFor, type Skin } from "../src/config.ts";
import { skins } from "../src/skins.ts";

function tile(s: Skin) {
  const face = el(
    "span",
    { class: "face icon-face" },
    graphic(s.art),
    el("span", { class: "label" }, s.title),
  );
  const peek = el(
    "span",
    { class: "face peek-face" },
    el(
      "span",
      { class: "highlight", id: "update-" + s.id },
      firstHighlight(s, false),
    ),
    el("span", { class: "label" }, s.title),
  );
  const props = {
    class: "tile " + s.art + " " + s.size + (s.pinned ? " pinned" : ""),
    "data-skin": s.id,
    "aria-label": s.title,
    "aria-describedby": "update-" + s.id,
  };
  const pane = el("span", { class: "pane", "aria-hidden": "true" }, face, peek);
  return s.url
    ? el(
        "a",
        { ...props, href: s.url, target: "_blank", rel: "noopener noreferrer" },
        pane,
      )
    : el(
        "button",
        { ...props, type: "button", "aria-haspopup": "dialog" },
        pane,
      );
}
function button(id: string, title: string, hidden = false) {
  return el(
    "button",
    { id, type: "button", hidden, "aria-label": title },
    el("span", {}, title),
  );
}
export function page(data = skins) {
  layoutFor(data);
  return (
    "<!doctype html>" +
    render(
      el(
        "html",
        { lang: "en" },
        el(
          "head",
          {},
          el("meta", { charset: "utf-8" }),
          el("meta", {
            "http-equiv": "Content-Security-Policy",
            content:
              "default-src 'none'; style-src 'self'; img-src 'self'; script-src 'self'; base-uri 'none'; form-action 'none'; object-src 'none'",
          }),
          el("meta", {
            name: "viewport",
            content: "width=device-width, initial-scale=1",
          }),
          el("meta", { name: "referrer", content: "no-referrer" }),
          el("title", {}, "skinhub · Live tiles"),
          el("link", { rel: "icon", href: "./mark.svg" }),
          el("link", { rel: "stylesheet", href: "./deck.css" }),
          el("script", { type: "module", src: "./app.js" }),
        ),
        el(
          "body",
          {},
          symbolPaints(),
          el(
            "main",
            {},
            el(
              "header",
              {},
              el(
                "h1",
                { class: "skin-brand" },
                el("img", {
                  src: "./mark.svg",
                  alt: "",
                  width: 44,
                  height: 44,
                }),
                "skinhub",
              ),
              el(
                "div",
                { class: "actions" },
                button("motion", "Pause tiles"),
                button("edit", "Edit", true),
                button("cancel", "Cancel", true),
                button("done", "Done", true),
              ),
              el(
                "div",
                { id: "edit-help", hidden: true },
                el(
                  "span",
                  { id: "instructions" },
                  "Drag a tile or select one to resize.",
                ),
                el(
                  "div",
                  { id: "sizes", role: "group", hidden: true },
                  ...["Small", "Medium", "Wide"].map((s) =>
                    el(
                      "button",
                      { type: "button", "data-size": s.toLowerCase() },
                      el("i", { "aria-hidden": "true" }),
                      s,
                    ),
                  ),
                ),
                button("pin", "Pin update", true),
                button("reset", "Reset"),
              ),
            ),
            el("div", {
              class: "visually-hidden",
              id: "announce",
              role: "status",
            }),
            el("div", { id: "layout-status", role: "status" }),
            el(
              "div",
              { class: "stage" },
              el("div", { class: "deck" }, ...data.map(tile)),
            ),
            el(
              "footer",
              {},
              el("span", {}, "Sample tiles · Changes saved in this browser"),
              el(
                "a",
                {
                  href: "https://github.com/idan-rubin/skinhub",
                  rel: "noreferrer",
                },
                "View on GitHub",
              ),
            ),
            el(
              "dialog",
              { "aria-labelledby": "title" },
              el("div", { class: "art" }),
              el("h2", { id: "title" }),
              el("ul", {}),
              el(
                "div",
                { class: "dialog-actions" },
                el("button", { id: "toggle", type: "button", hidden: true }),
                button("close", "Close"),
              ),
              el("div", { id: "save-status", role: "status" }),
            ),
          ),
        ),
      ),
    )
  );
}
