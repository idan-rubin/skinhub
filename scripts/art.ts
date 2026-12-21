import { el } from "./element.ts";
import { banner } from "./banners.ts";
import { isPaperSymbol, symbol as paperSymbol } from "./symbols.ts";
import type { Skin } from "../src/config.ts";

const path = (d: string, fill: string, opacity = 1) =>
  el("path", { d, fill, opacity });
const dot = (cx: number, cy: number, r: number, fill: string, opacity = 1) =>
  el("circle", { cx, cy, r, fill, opacity });
const line = (d: string, stroke: string, width = 2) =>
  el("path", {
    d,
    fill: "none",
    stroke,
    "stroke-width": width,
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
  });
const star = (x: number, y: number, r: number) =>
  el(
    "g",
    { transform: "translate(" + x + " " + y + ") scale(" + r + ")" },
    path(
      "M0 -1 Q.08 -.07 1 0 Q.07 .1 0 1 Q-.08 .08 -1 0 Q-.08 -.08 0 -1",
      "#fff",
    ),
  );
const stars = [
  star(21, 25, 5),
  star(88, 56, 3),
  star(71, 10, 2.5),
  dot(9, 77, 1, "white"),
  dot(84, 23, 1, "white"),
  dot(72, 86, 1.4, "white"),
];
function landscape(sea: boolean) {
  const water = sea ? "#451e64" : "#0c4877";
  return [
    ...Array.from({ length: 21 }, (_, i) =>
      dot(
        4 + ((i * 43) % 190),
        6 + ((i * 17) % 36),
        i % 3 === 0 ? 0.55 : 0.28,
        "white",
        0.8,
      ),
    ),
    dot(134, 40, 31, "#fff2c8", 0.09),
    dot(134, 40, 24, "#fff2c8", 0.14),
    dot(134, 40, 17, sea ? "#fff3be" : "#dbfff8"),
    ...(sea
      ? [
          path(
            "M0 48 L22 57 44 52 71 63 101 61 139 66 159 58 181 53 200 39V100H0Z",
            "#b34c78",
          ),
          path(
            "M0 56 L24 58 48 65 92 67 122 67 165 64 200 49V100H0Z",
            "#702c6d",
          ),
          line(
            "M74 28 q4 -1 6 3 q2 -4 6 -4 M92 22 q2 0 4 2 q2 -3 4 -3",
            "#67274f",
            1.25,
          ),
          path("M0 67 H200V100 H0Z", "#8b3f79"),
          path("M0 70 Q41 75 96 69 T200 71V100H0Z", "#532262"),
          path(
            "M107 68h50l-38 1 33 2-34 1 37 2-47 1 32 1-20 3 21 2-34 1 20 2-14 2 40 1-25 -4 22 -3-18 -3 32 -1-19 -2 28 -3z",
            "#ffb079",
            0.8,
          ),
          path("M98 38 L98 67 77 67Q89 56 98 38Z", "#fff5ca"),
          path("M100 43 L100 67 111 67Z", "#ffce79"),
          path("M74 69H114L109 74 H82Z", "#240f46"),
          path("M0 90 Q31 80 83 87 T200 79 V100H0Z", "#221539", 0.8),
          path("M155 67 L160 61 181 58 188 51 200 47V71Z", "#30163f"),
          path("M171 59L173 42H176L178 59Z", "#ffe7bb"),
          path("M171 43V39L174.5 36L178 39V43Z", "#38143e"),
          dot(174.5, 41, 1.4, "#ffe9b7"),
        ]
      : [
          path(
            "M-4 69L23 41 35 46 59 19 90 49 108 35 133 54 158 29 203 67V101H-4Z",
            "#76bfd0",
          ),
          path(
            "M0 67L32 48 59 19 51 38 62 32 78 55 108 35 97 55 113 50 146 66 161 53 200 70V100H0Z",
            "#367ba4",
          ),
          path(
            "M36 45L59 19 80 39 66 32 63 40 55 32 51 43 49 38Z M90 50L108 35 124 48 110 42 105 48 103 43Z",
            "#edffff",
          ),
          path(
            "M0 51L32 58 47 50 75 65 97 58 114 61 132 54 146 59 177 40 200 48V100H0Z",
            "#165680",
          ),
          path("M0 61L45 66 78 64 116 62 161 66 200 54V100H0Z", "#279aaf"),
          path(
            "M68 67H156L106 69 147 71 86 72 123 74 68 75 109 77 93 80 150 79 125 75 159 73 132 70 181 67Z",
            "#b2ffff",
            0.75,
          ),
          path(
            "M0 61L25 69 47 70 82 82 139 78 165 68 200 56V100H0Z",
            "#0a3656",
          ),
          ...[3, 14, 24, 35, 44, 154, 165, 175, 187, 196].map((x, i) =>
            el(
              "g",
              {
                transform:
                  "translate(" +
                  x +
                  " " +
                  (x < 50 ? 74 : 78) +
                  ") scale(" +
                  (0.55 +
                    (Math.abs(95 - x) / 90) * (i % 3 === 1 ? 1.3 : 0.75)) +
                  ")",
              },
              path(
                "M0 -25L-5 -13H-3L-8 -5H-5L-10 1H10L5 -5H8L3 -13H5Z",
                "#072843",
              ),
            ),
          ),
          path("M0 64L42 79 80 85 117 80 167 75 200 62V100H0Z", "#061e40"),
        ]),
    ...Array.from({ length: 9 }, (_, i) =>
      line(
        "M" +
          (26 + i * 17) +
          " " +
          (72 + ((i * 5) % 11)) +
          "h" +
          (4 + (i % 4) * 2),
        i % 2 ? "#fff6" : water,
        0.55,
      ),
    ),
  ];
}
function symbol(
  art: Exclude<Skin["art"], "fox" | "pick" | Parameters<typeof paperSymbol>[0]>,
) {
  switch (art) {
    case "sail":
    case "mountains":
      return landscape(art === "sail");
    case "record":
      return [
        dot(50, 50, 43, "#2e123b"),
        dot(50, 50, 41, "#170f2d"),
        ...[23, 25, 27, 32, 34, 36, 38].map((r) =>
          el("circle", {
            cx: 50,
            cy: 50,
            r,
            fill: "none",
            stroke: "#fbcdff",
            "stroke-opacity": 0.16,
            "stroke-width": 0.65,
          }),
        ),
        path(
          "M50 50L17 25A42 42 0 0 1 41 9Z M50 50L83 75A42 42 0 0 1 59 91Z",
          "#ffb9d1",
          0.28,
        ),
        dot(50, 50, 18, "#ffb958"),
        dot(50, 50, 15, "#ff7276"),
        dot(50, 50, 4, "#35122a"),
        line("M87 14V45L75 63", "#ffe9d7", 3),
        dot(87, 14, 6, "#ffe9d7"),
        dot(87, 14, 3, "#fb7f96"),
        line("M78 58L72 67", "#fff", 6),
      ];
    case "plant":
      return [
        dot(50, 47, 41, "#dbffbb", 0.14),
        line(
          "M51 72Q44 36 65 18M50 66Q40 45 21 36M51 71Q58 52 78 47",
          "#cdff92",
          3,
        ),
        path("M50 41 Q38 11 76 6 Q78 40 50 41Z", "#c8fb77"),
        path("M48 58 Q10 63 10 25 Q43 22 48 58Z", "#91ed92"),
        path("M54 66 Q58 36 90 38 Q88 67 54 66Z", "#dcfa78"),
        line("M50 44L65 21M44 56L25 38M57 64L76 49", "#259782", 1.5),
        path("M28 67H73L66 90Q50 96 35 90Z", "#ffad6c"),
        path("M28 67H73L70 78H30Z", "#db6556"),
        el("rect", {
          x: 24,
          y: 64,
          width: 53,
          height: 9,
          rx: 3,
          fill: "#ffecc7",
        }),
        star(27, 14, 5),
        star(82, 77, 3),
      ];
    case "planet":
      return [
        ...stars,
        dot(49, 51, 30, "#ffc376"),
        path(
          "M20 44Q30 10 63 25Q39 21 20 44ZM20 60Q45 49 70 29Q85 47 76 65Q47 97 20 60Z",
          "#fd769a",
        ),
        path("M28 72Q63 66 79 46Q83 64 63 78Q44 86 28 72Z", "#b94585"),
        el("ellipse", {
          cx: 50,
          cy: 51,
          rx: 49,
          ry: 10,
          transform: "rotate(-25 50 51)",
          fill: "none",
          stroke: "#fff1c7",
          "stroke-width": 4,
        }),
        path("M22 39Q31 18 55 21Q71 24 77 39Q57 51 36 54Z", "#ffc376"),
        line("M26 39Q47 40 63 26", "#ff9d67", 4),
      ];
    case "moon":
      return [
        ...stars,
        path("M64 12A39 39 0 1 0 89 63A34 34 0 0 1 64 12", "#fff3bd"),
        star(69, 36, 13),
      ];
    case "mail":
      return [
        el("rect", {
          x: 8,
          y: 21,
          width: 84,
          height: 59,
          rx: 8,
          fill: "#fff3cc",
        }),
        line("M10 28L50 58 90 28", "#ed6c53", 5),
        dot(77, 23, 13, "#fc476e"),
        dot(77, 23, 6, "#fff"),
      ];
    case "clock":
      return [
        dot(50, 55, 36, "#fff"),
        dot(50, 55, 29, "#152e63"),
        line("M50 34V55L67 60M41 8H59M50 8V18M78 32L85 25", "#fff", 6),
      ];
    case "camera":
      return [
        path("M8 29H28L34 18H66L72 29H92V82H8Z", "#fff1d3"),
        dot(50, 55, 23, "#242a58"),
        dot(50, 55, 15, "#28abcc"),
        dot(44, 49, 6, "#affbff"),
        dot(81, 39, 4, "#fb7963"),
      ];
  }
}
export function graphic(art: Skin["art"]) {
  if (art === "fox" || art === "pick") return banner(art);
  if (isPaperSymbol(art)) return paperSymbol(art);
  const scene = art === "sail" || art === "mountains";
  return el(
    "svg",
    {
      viewBox: scene ? "0 0 200 100" : "0 0 100 100",
      preserveAspectRatio: scene ? "xMidYMid slice" : "xMidYMid meet",
      class: scene ? "scene" : "glyph",
      "aria-hidden": "true",
    },
    ...symbol(art),
  );
}
