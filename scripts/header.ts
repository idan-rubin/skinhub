import { el } from "./element.ts";

function divEditHelp() {
  return el(
    "div",
    { id: "edit-help", hidden: "" },
    el("span", { id: "instructions" }, "Drag to move or tap a tile to resize."),
    " ",
    el(
      "div",
      { id: "sizes", role: "group", "aria-label": "Tile size", hidden: "" },
      el(
        "button",
        { type: "button", "data-size": "small" },
        el("i", { "aria-hidden": "true" }),
        "Small",
      ),
      " ",
      el(
        "button",
        { type: "button", "data-size": "medium" },
        el("i", { "aria-hidden": "true" }),
        "Medium",
      ),
      " ",
      el(
        "button",
        { type: "button", "data-size": "wide" },
        el("i", { "aria-hidden": "true" }),
        "Wide",
      ),
    ),
    " ",
    el(
      "button",
      { type: "button", id: "reset", "aria-label": "Reset tile layout" },
      "Reset",
    ),
  );
}

export function header() {
  return el(
    "header",
    {},
    el(
      "h1",
      { class: "skin-brand" },
      el(
        "span",
        { class: "brand-mark", "aria-hidden": "true" },
        el("img", { src: "./mark.svg", width: "44", height: "44", alt: "" }),
        el(
          "svg",
          { class: "brand-face", viewBox: "0 0 28 28", focusable: "false" },
          el("rect", {
            x: "5",
            y: "5",
            width: "18",
            height: "18",
            rx: "5",
            fill: "#171925",
          }),
          el("circle", { cx: "10", cy: "11", r: "1.25", fill: "#edc8ed" }),
          el("path", {
            d: "M16 11q1.5-1.5 3 0 M10 15q4 5 8 0",
            fill: "none",
            stroke: "#edc8ed",
            "stroke-width": "1.4",
            "stroke-linecap": "round",
          }),
        ),
      ),
      " ",
      el("span", {}, "skinhub"),
    ),
    " ",
    el(
      "div",
      { class: "actions" },
      el(
        "div",
        { class: "view-switch", hidden: "" },
        el(
          "button",
          {
            type: "button",
            id: "view",
            title: "Tile display",
            "aria-label": "Tile display",
            "aria-expanded": "false",
            "aria-controls": "view-panel",
          },
          el(
            "svg",
            {
              viewBox: "0 0 24 24",
              width: "22",
              height: "22",
              fill: "none",
              stroke: "currentColor",
              "stroke-width": "1.7",
              "stroke-linecap": "round",
              "aria-hidden": "true",
            },
            el("path", { d: "M2 12Q6 5 12 5T22 12Q18 19 12 19T2 12Z" }),
            el("circle", { cx: "12", cy: "12", r: "3.25" }),
            el("path", { class: "privacy-line", d: "M3 3l18 18" }),
          ),
        ),
        el(
          "div",
          {
            id: "view-panel",
            role: "group",
            "aria-label": "Tile display",
            hidden: "",
          },
          ...[
            ["live", "Live tiles"],
            ["details", "Show details"],
            ["logos", "Logos only"],
          ].map(([value, label]) =>
            el(
              "button",
              { type: "button", "data-view": value, "aria-pressed": "false" },
              label,
            ),
          ),
        ),
      ),
      el(
        "button",
        {
          type: "button",
          id: "motion",
          hidden: "",
          "aria-label": "Pause tiles",
        },
        el("span", {}, "Pause tiles"),
      ),
      " ",
      el(
        "button",
        { type: "button", id: "edit", hidden: "", "aria-label": "Edit tiles" },
        el(
          "svg",
          {
            width: "17",
            height: "17",
            viewBox: "0 0 20 20",
            fill: "none",
            stroke: "currentColor",
            "stroke-width": "1.6",
            "stroke-linejoin": "round",
            "aria-hidden": "true",
          },
          el("path", {
            d: "m3 13 10-10a2.8 2.8 0 0 1 4 4L7 17l-5 1zM11.5 4.5l4 4",
          }),
        ),
        "\n      Edit\n    ",
      ),
      " ",
      el("button", { type: "button", id: "cancel", hidden: "" }, "Cancel"),
      " ",
      el("button", { type: "button", id: "done", hidden: "" }, "Done"),
    ),
    " ",
    divEditHelp(),
  );
}
