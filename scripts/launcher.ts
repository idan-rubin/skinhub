import { el, render } from "./element.ts";
import { header } from "./header.ts";
import type { Size } from "../src/grid.ts";

type Node = ReturnType<typeof el>;
type Tile = {
  id: string;
  title: string;
  size: Size;
  emblem: Node;
  theme: string;
  kind?: string;
  url?: string;
  tool?: boolean;
};

export function tile({
  id,
  title,
  size,
  emblem,
  theme,
  kind,
  url,
  tool,
}: Tile) {
  const props = {
    class: ["tile", size, theme].filter(Boolean).join(" "),
    [tool ? "data-tool" : "data-skin"]: id,
    ...(kind ? { "data-kind": kind } : {}),
    "data-name": title,
    "aria-label": title,
  };
  const label = el("span", { class: "label" }, title);
  const face = el("span", { class: "face icon-face" }, emblem, label);
  const back = el(
    "span",
    { class: "face peek-face" },
    el("strong", { class: "peek-message", dir: "auto" }),
    label,
  );
  const pane = el(
    "span",
    { class: "pane", "aria-hidden": "true" },
    face,
    ...(tool ? [] : [back]),
  );
  const content = tool
    ? [pane]
    : [
        pane,
        el(
          "span",
          { class: "tile-badge", hidden: true, "aria-hidden": "true" },
          "!",
        ),
        el("span", { class: "tile-status", hidden: true }),
      ];
  return url
    ? el(
        "a",
        {
          ...props,
          href: url,
          ...(tool && id === "links"
            ? {}
            : { target: "_blank", rel: "noopener noreferrer" }),
        },
        ...content,
      )
    : el(
        "button",
        { ...props, type: "button", "aria-haspopup": "dialog" },
        ...content,
      );
}

export function launcher(options: {
  head: Node[];
  tiles: Node[];
  footer: Node[];
  workbench?: Node;
  dialog?: Node;
}) {
  const { head, tiles, workbench, footer, dialog } = options;
  return (
    "<!doctype html>\n" +
    render(
      el(
        "html",
        { lang: "en" },
        el(
          "head",
          {},
          el("meta", { charset: "utf-8" }),
          el("meta", {
            name: "viewport",
            content: "width=device-width,initial-scale=1",
          }),
          el("meta", { name: "referrer", content: "no-referrer" }),
          el("meta", { name: "theme-color", content: "#090d20" }),
          ...head,
          el("link", { rel: "icon", href: "./mark.svg" }),
          el("link", { rel: "stylesheet", href: "./deck.css" }),
        ),
        el(
          "body",
          {},
          el(
            "main",
            {},
            header(),
            el("div", {
              class: "visually-hidden",
              id: "announce",
              role: "status",
            }),
            el("div", { id: "layout-status", role: "status" }),
            el(
              "div",
              { class: "stage" },
              el("div", { class: "deck" }, ...tiles),
              ...(workbench ? [workbench] : []),
            ),
            el(
              "footer",
              {},
              ...footer.slice(0, 1),
              el(
                "button",
                { type: "button", id: "next-details", hidden: true },
                "Next highlights",
              ),
              ...footer.slice(1),
            ),
            ...(dialog ? [dialog] : []),
          ),
        ),
      ),
    )
  );
}
