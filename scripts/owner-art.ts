import { maskFace } from "../src/masks.ts";
import { el } from "./element.ts";

export function svgTheaterMasks() {
  return el(
    "svg",
    {
      class: "theater-masks",
      viewBox: "0 0 184 150",
      "aria-hidden": "true",
      focusable: "false",
    },
    el(
      "defs",
      {},
      el(
        "linearGradient",
        { id: "theater-violet", x1: ".08", y1: "0", x2: ".8", y2: "1" },
        el("stop", { "stop-color": "#fff7ff" }),
        " ",
        el("stop", {
          offset: ".32",
          "stop-color": "#e2d4ff",
          "stop-opacity": ".91",
        }),
        " ",
        el("stop", {
          offset: ".68",
          "stop-color": "#b599ff",
          "stop-opacity": ".76",
        }),
        " ",
        el("stop", {
          offset: "1",
          "stop-color": "#936ad8",
          "stop-opacity": ".85",
        }),
      ),
      el(
        "linearGradient",
        { id: "theater-gold", x1: ".1", y1: ".05", x2: ".79", y2: "1" },
        el("stop", { "stop-color": "#fffde9" }),
        " ",
        el("stop", {
          offset: ".35",
          "stop-color": "#ffe7a4",
          "stop-opacity": ".96",
        }),
        " ",
        el("stop", {
          offset: ".75",
          "stop-color": "#ffc164",
          "stop-opacity": ".91",
        }),
        " ",
        el("stop", {
          offset: "1",
          "stop-color": "#ff914a",
          "stop-opacity": ".88",
        }),
      ),
      el(
        "g",
        { id: "theater-glaze", fill: "none", stroke: "#fff" },
        el("path", {
          d: "M-34-36Q-4-28 30-36M-34-30Q-34-17-32-10",
          "stroke-width": "2.5",
          opacity: ".78",
        }),
        el("path", {
          d: "M-25 15Q-18 28-5 34",
          "stroke-width": "2",
          opacity: ".57",
        }),
        el("path", {
          d: "M0-16L-4-1Q-2 1 4-1",
          "stroke-width": "1.6",
          opacity: ".68",
        }),
        el("path", {
          d: "M1-16L6 0L0 2Z",
          fill: "#4e1245",
          stroke: "none",
          opacity: ".16",
        }),
      ),
    ),
    el(
      "g",
      {
        "fill-rule": "evenodd",
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
      },
      el(
        "g",
        { transform: "translate(122 60) rotate(15)" },
        el(
          "g",
          { class: "tragedy" },
          el("path", {
            fill: "url(#theater-violet)",
            stroke: "#f9edff",
            "stroke-width": "1.7",
            d: maskFace(0),
          }),
          el("use", { href: "#theater-glaze" }),
        ),
      ),
      el(
        "g",
        { transform: "translate(61 88) rotate(-15)" },
        el(
          "g",
          { class: "comedy" },
          el("path", {
            fill: "url(#theater-gold)",
            stroke: "#fff3c7",
            "stroke-width": "1.8",
            d: maskFace(1),
          }),
          el("use", { href: "#theater-glaze" }),
        ),
      ),
    ),
  );
}

export function svgCamel() {
  return el(
    "svg",
    {
      class: "route-camel",
      viewBox: "-2 -4 180 136",
      focusable: "false",
      "aria-hidden": "true",
    },
    el(
      "defs",
      {},
      el("image", {
        id: "route-signature",
        href: "/brand/route.png",
        width: "588",
        height: "148",
      }),
      el(
        "clipPath",
        { id: "camel-body" },
        el("path", { d: "M0 60H65V66H140V130H0Z" }),
      ),
      el(
        "clipPath",
        { id: "camel-head" },
        el("path", { d: "M86 0H174V72H65V38H78L86 18Z" }),
      ),
      el(
        "clipPath",
        { id: "camel-ear" },
        el("path", { d: "M50 7H86L90 22L83 38H50Z" }),
      ),
    ),
    el("use", { href: "#route-signature", "clip-path": "url(#camel-body)" }),
    el(
      "g",
      { class: "camel-head" },
      el("use", { href: "#route-signature", "clip-path": "url(#camel-head)" }),
      el(
        "g",
        { class: "camel-ear" },
        el("use", {
          href: "#route-signature",
          "clip-path": "url(#camel-ear)",
        }),
      ),
    ),
  );
}

export function svgCity() {
  return el(
    "svg",
    {
      class: "city-mark",
      viewBox: "0 0 164 150",
      focusable: "false",
      "aria-hidden": "true",
    },
    el(
      "defs",
      {},
      el(
        "linearGradient",
        { id: "city-stone", x1: "0", y1: "0", x2: ".65", y2: "1" },
        el("stop", { "stop-color": "#ffcea0" }),
        el("stop", { offset: ".58", "stop-color": "#e88c63" }),
        el("stop", { offset: "1", "stop-color": "#bc5a4c" }),
      ),
      el(
        "linearGradient",
        { id: "city-glass", x1: "0", y1: "0", x2: "1", y2: "1" },
        el("stop", { "stop-color": "#e3f8ff", "stop-opacity": ".64" }),
        el("stop", {
          offset: "1",
          "stop-color": "#91b5ff",
          "stop-opacity": ".26",
        }),
      ),
      el(
        "linearGradient",
        { id: "city-warm", x1: "0", y1: "0", x2: "0", y2: "1" },
        el("stop", { "stop-color": "#fffad0" }),
        el("stop", { offset: "1", "stop-color": "#ffc147" }),
      ),
      el(
        "g",
        { id: "city-window" },
        el("rect", {
          x: "-8",
          width: "16",
          height: "21",
          rx: "2",
          fill: "#723f45",
        }),
        el("path", { d: "M-6 2H6V19H-6Z", fill: "#22345c" }),
        el("path", {
          d: "M-6 2H6V19H-6Z",
          fill: "url(#city-warm)",
          opacity: "var(--lit,0)",
        }),
        el("path", { d: "M-6 9H6", stroke: "#713f45", "stroke-width": "1.8" }),
        el("path", {
          d: "M-10 0H10M-9 21H9",
          stroke: "#ffe0af",
          "stroke-width": "3",
          "stroke-linecap": "round",
        }),
      ),
      el(
        "g",
        { id: "city-neighbor" },
        el("path", {
          d: "M0 0H35V84H0Z",
          fill: "url(#city-glass)",
          stroke: "#d2f3ff",
          "stroke-opacity": ".54",
        }),
        el("path", {
          d: "M-2 0H35",
          stroke: "#d1edff",
          "stroke-width": "4",
          "stroke-linecap": "round",
        }),
        el("path", {
          d: "M10 10V22M24 10V22M10 34V46M24 34V46M10 58V70M24 58V70",
          stroke: "#294886",
          "stroke-width": "7",
          "stroke-opacity": ".7",
        }),
      ),
    ),
    el("use", { href: "#city-neighbor", x: "11", y: "49" }),
    el("use", {
      href: "#city-neighbor",
      transform: "translate(118 38) scale(1 1.13)",
    }),
    el("path", { d: "M99 20V6H114V20", fill: "#c76c51" }),
    el("path", {
      d: "M97 6H116",
      stroke: "#ffc690",
      "stroke-width": "4",
      "stroke-linecap": "round",
    }),
    el("path", {
      d: "M40 20H124V134H40Z",
      fill: "url(#city-stone)",
      stroke: "#ffce9f",
      "stroke-width": "1.5",
    }),
    el("path", { d: "M40 21H124V28H40Z", fill: "#904451" }),
    el("path", {
      d: "M41 25H123M41 119H123",
      stroke: "#a65142",
      "stroke-width": "3",
    }),
    el("path", {
      d: "M37 20H127",
      stroke: "#ffb07b",
      "stroke-width": "8",
      "stroke-linecap": "round",
    }),
    el("path", {
      d: "M34 16H130M42 25H122",
      stroke: "#ffe1b0",
      "stroke-width": "4",
      "stroke-linecap": "round",
    }),
    el("use", { href: "#city-window", x: "56", y: "34", class: "window-lit" }),
    el("use", { href: "#city-window", x: "82", y: "34" }),
    el("use", {
      href: "#city-window",
      x: "108",
      y: "34",
      class: "city-light",
    }),
    el("use", { href: "#city-window", x: "56", y: "63" }),
    el("use", { href: "#city-window", x: "82", y: "63", class: "window-lit" }),
    el("use", { href: "#city-window", x: "108", y: "63" }),
    el("use", {
      href: "#city-window",
      x: "82",
      y: "92",
      class: "city-light downstairs",
    }),
    el("use", {
      href: "#city-window",
      x: "108",
      y: "92",
      class: "window-lit",
    }),
    el("path", {
      d: "M46 121V100a10 10 0 0 1 20 0V121Z",
      fill: "#19364b",
      stroke: "#ffdcaa",
      "stroke-width": "3",
    }),
    el("path", { d: "M49 100a7 7 0 0 1 14 0Z", fill: "url(#city-warm)" }),
    el("circle", { cx: "61", cy: "111", r: "1.8", fill: "#ffda77" }),
    el("path", {
      d: "M7 134H157",
      stroke: "#bbdcff",
      "stroke-width": "4",
      "stroke-linecap": "round",
    }),
    el("path", { d: "M43 120H69L77 144H35Z", fill: "#814a47" }),
    el(
      "g",
      { "stroke-linecap": "round", fill: "none" },
      el("path", {
        d: "M43 120H69M41 126H71M39 132H73M37 138H75M35 144H77",
        stroke: "#ffdbac",
        "stroke-width": "3.5",
      }),
      el("path", {
        d: "M42 120V110L33 132V143M70 120V110L79 132V143",
        stroke: "#17283f",
        "stroke-width": "3.5",
        "stroke-linejoin": "round",
      }),
    ),
  );
}
