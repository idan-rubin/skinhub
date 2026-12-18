import { el } from "./element.ts";
import { svgCamel, svgCity, svgTheaterMasks } from "./owner-art.ts";
import { launcher, tile } from "./launcher.ts";
import { profile, type Profile } from "../worker/profile.ts";
import type { Size } from "../src/grid.ts";

const title = (id: string) => "__title_" + id + "__";
const href = (id: string) => "__href_" + id + "__";

function logo(kind: string, ext: "svg" | "png") {
  return el(
    "span",
    { class: "skin-logo art art-" + kind },
    el("img", { src: "/brand/" + kind + "." + ext, alt: "" }),
  );
}
function tool(id: "template" | "links", path: string) {
  return tile({
    id,
    title: title(id),
    url: href(id),
    size: "small",
    tool: true,
    theme: id === "links" ? "all" : "template",
    emblem: el(
      "span",
      { class: "emblem" },
      el(
        "svg",
        {
          viewBox: "0 0 32 32",
          fill: "none",
          stroke: "currentColor",
          "stroke-width": "1.75",
          "aria-hidden": "true",
        },
        el("path", { d: path }),
      ),
    ),
  });
}
export function indexPage(p: Profile = profile) {
  function card(
    kind: keyof Profile,
    size: Size,
    theme: string,
    ...art: ReturnType<typeof el>[]
  ) {
    const id = p[kind];
    return tile({
      id,
      kind,
      size,
      theme,
      title: title(id),
      url: href(id),
      emblem: el("span", { class: "emblem" }, ...art),
    });
  }
  return launcher({
    head: [
      el("meta", { name: "robots", content: "noindex,nofollow" }),
      el("meta", { name: "skinhub-layout", content: "__SKINHUB_LAYOUT__" }),
      el("title", {}, "skinhub"),
      el("script", { src: "./deck.js", type: "module" }),
    ],
    tiles: [
      card(
        "theater",
        "wide",
        "play cycling",
        el(
          "span",
          { class: "theater-title" },
          el("span", { class: "theater-mark" }, p.wordmark),
          el("span", { class: "lead" }, p.tagline),
        ),
        svgTheaterMasks(),
      ),
      card("route", "medium", "cycling", svgCamel()),
      card("community", "medium", "cycling", logo("community", "svg")),
      card("city", "medium", "city cycling", svgCity()),
      card("calendar", "small", "date", logo("calendar", "png")),
      card("trend", "small", "weight", logo("trend", "svg")),
      tool("template", "m11 8-8 8 8 8m10-16 8 8-8 8M18 6l-4 20"),
      tool(
        "links",
        "M5 5h5v5H5zm9 0h5v5h-5zm9 0h5v5h-5zM5 14h5v5H5zm9 0h5v5h-5zm9 0h5v5h-5zM5 23h5v5H5zm9 0h5v5h-5zm9 0h5v5h-5z",
      ),
    ],
    workbench: el(
      "section",
      { id: "workbench", tabindex: "-1", "aria-labelledby": "extras" },
      el("h2", { id: "extras" }, "Workbench"),
      el(
        "ul",
        {},
        ...[p.starter, p.preview, p.notes, p.studio].map((id) =>
          el(
            "li",
            {},
            el(
              "a",
              { href: href(id), target: "_blank", rel: "noopener noreferrer" },
              title(id),
            ),
          ),
        ),
      ),
    ),
    footer: [
      el("span", {}, "Private launchpad"),
      el("span", { id: "checked", role: "status" }, "Waiting for highlights"),
    ],
  });
}
