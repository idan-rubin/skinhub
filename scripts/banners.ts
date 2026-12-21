import { el } from "./element.ts";

const paper = "#fff3d8";
const cut = (d: string, fill: string) => el("path", { d, fill });

function fox() {
  return el(
    "g",
    { transform: "translate(120 4)" },
    // Haunches, white-gold bib and paws.
    cut("M0 70L15 35H30L40 66L30 76Q5 78 0 70Z", "#d73902"),
    cut("M0 70L15 35L19 55Z", "#ff9805"),
    cut("M0 70L12 46L15 35Z", "#ffd035"),
    cut("M9 63L20 55L26 76L13 75Z", "#ac2400"),
    cut("M31 40L36 54L25 61Z", "#fb6904"),
    cut("M13 35L22 76L32 36Z", "#aa2604"),
    cut("M13 35L21 76L31 36Z", "#ffcf39"),
    cut("M13 35L24 46L21 76Z", "#ffb215"),
    cut("M13 35L17 46L21 76Z", "#ffe879"),
    cut("M8 71C7 65 14 62 17 69L20 76Q10 78 8 71Z", "#ff7103"),
    cut("M8 71C7 65 14 62 17 69Q10 61 14 76Q9 75 8 71Z", "#ff9211"),
    cut("M22 76L25 69Q29 61 33 69L31 76Z", "#ff8607"),
    cut("M22 76L25 69Q28 63 31 66Q28 66 22 76Z", "#ffac18"),
    // Curled tail with a folded, cream tip.
    cut("M30 76Q30 39 63 37C56 49 71 80 30 76Z", "#ee4601"),
    cut("M30 76Q30 39 63 37L48 58Z", "#ff7406"),
    cut("M30 76Q30 39 63 37Q35 43 30 76Z", "#ffae1d"),
    cut("M30 76L48 58Q39 71 30 76Z", "#ff9512"),
    cut("M30 76Q49 75 58 64Q52 78 30 76Z", "#d73500"),
    cut("M37 53L39 46Q46 38 63 37Q59 44 60 53L58 64L54 56L48 59L47 52Z", paper),
    cut("M37 53Q39 40 63 37Q45 41 37 53Z", "#fffef5"),
    cut("M48 59L63 37Q60 43 60 53L58 64L54 56Z", "#ffdfac"),
    cut("M37 53L47 51L48 59L46 52Z", "#fff"),
    // The ears fold behind the two planes of the forehead.
    cut("M1 25L10 0L24 14L45 2L49 28Z", "#f95504"),
    cut("M1 25L10 0L16 17Z", "#f44403"),
    cut("M10 0L16 17L22 13Z M30 13L45 2L36 18Z", "#ff7d0a"),
    cut("M1 25L10 0L22 13L10.5 1Z M30 13L45 2L49 28L44.6 3Z", "#ffad21"),
    cut("M1 25L21 12L31 12.5L50 28L24 46Z", "#84240050"),
    cut("M0 25L21 12L31 12.5L50 28L24 45Z", paper),
    cut("M0 25L21 12L31 12.5L50 28L33 26L24 45L18 25Z", "#ffac16"),
    cut("M0 25L21 12L18 25Z", "#ffcf38"),
    cut("M16 15L21 12L24 45L18 25Z", "#ffc02a"),
    cut("M24 45L31 12.5L42 22L33 26Z", "#ff8507"),
    cut("M24 45L21 12L22 12L24 45L30 12.5H31Z", "#ffdd69"),
    cut("M0 25L21 12L31 12.5L50 28L31 13L21 12.4Z", "#fff3b5"),
    cut("M0 25L18 25L24 45L15 26Z M24 45L33 26L50 28L35 27Z", "#ffdda2"),
    cut(
      "M0 25L18 25L24 45L18.4 24.5Z M24 45L33 26L50 28L32.5 25.6Z",
      "#fffef3",
    ),
    el("circle", { cx: 15.8, cy: 30.5, r: 1.7, fill: "#322019" }),
    el("circle", { cx: 34.5, cy: 31.1, r: 1.7, fill: "#322019" }),
    cut("M21.4 41.8C21 39.8 28 40 27 42L24 45Z", "#321f18"),
    cut("M21.5 42Q21 40 25 40.5L24 45Z", "#513220"),
  );
}

function roomFour() {
  // Lettering drawn as outlines to keep the playful serifs at any size.
  const o =
    "M0 0C0 -11 15 -11 15 0C15 11 0 11 0 0ZM5 0C5 7 10 7 10 0C10 -7 5 -7 5 0Z";
  return el(
    "g",
    { transform: "rotate(-2 66 42)", fill: paper, "fill-rule": "evenodd" },
    el("path", {
      d: "M19 29H29C40 29 40 40 32 42L35 48Q36 50 37.5 50V52H33Q31 52 30 49L27.5 43H26V49L28 50V52H18V50L20.5 49V32L19 31ZM26 32V40H28Q32 40 32 36Q32 32 28 32Z",
    }),
    el("path", { d: o, transform: "translate(37.5 44.5) scale(.95 1)" }),
    el("path", { d: o, transform: "translate(52.8 44) scale(.95 1)" }),
    el("path", {
      d: "M68 37L74 35.8V38Q79 33.5 82 38Q90.5 32 90.5 41V49L92 49.5V52H84.5V49.5L85.5 49V42Q85.5 38 82.5 40.5V49L83.5 49.5V52H76.5V49.5L77.5 49V42Q77.5 38 74.5 40.5V49L75.5 49.5V52H68V49.5L69.5 49V40L68 39.5Z",
    }),
    el("path", {
      d: "M97 43L108 29H112V43H115V46.5H112V49L114 49.5V52H104V49.5L107 49V46.5H97ZM101 43H107V35Z",
    }),
    cut(
      "M29 63C40 57 80 54 99 58Q103 60 99 60Q69 58 30 64Q27 64 29 63Z",
      "#ffbc00",
    ),
  );
}

function pick() {
  return el(
    "g",
    { transform: "translate(120 4)" },
    cut(
      "M32 75C22 75 1 42 1 25C1 11 13 5 32 5S63 11 63 25C63 42 42 75 32 75Z",
      "#032630",
    ),
    cut(
      "M32 73C22 73 1 40 1 23C1 9 13 3 32 3S63 9 63 23C63 40 42 73 32 73Z",
      "#05424c",
    ),
    cut("M1 23C1 9 13 3 32 3S63 9 63 23L20 39Z", "#0a5360"),
    cut("M1 23C1 9 13 3 32 3L42 4L28 33Z", "#156572"),
    cut("M32 73Q27 73 20 65L48 29L63 23C63 40 42 73 32 73Z", "#063440"),
    cut("M1 23C1 9 13 3 32 3S63 9 63 23Q61 4 32 4Q4 4 1 23Z", "#32afbd"),
    cut("M43 5L33 31H49L19 66L29 41H16Z", "#012733"),
    cut("M43 4L33 28H49L19 64L29 39H16Z", paper),
    cut("M43 4L33 28H27Z M19 64L29 39H34Z", "#ffdeac"),
    cut("M16 39L43 4L27 28H49Z", "#fffef3"),
  );
}

function bandName() {
  const line = (text: string, y: number, length: number, size: number) =>
    el(
      "text",
      {
        x: 0,
        y,
        "font-size": size,
        textLength: length,
        lengthAdjust: "spacingAndGlyphs",
      },
      text,
    );
  return el(
    "g",
    {
      transform: "translate(64 45) rotate(-7) skewX(-8)",
      fill: paper,
      "font-family": "Impact, Arial Black, system-ui, sans-serif",
      "font-weight": 950,
      "letter-spacing": 0.25,
      "text-anchor": "middle",
    },
    cut("M-51 -25H-14V-22Z M51 -25H14V-22Z", paper),
    line("THE", -20, 21, 11),
    line("EMERGENCY", 1, 102, 23),
    line("CONTACTS", 24, 102, 25),
  );
}

export function banner(art: "fox" | "pick") {
  return el(
    "svg",
    { class: "glyph banner", viewBox: "0 0 200 84", "aria-hidden": "true" },
    el("g", { class: "wordmark" }, art === "fox" ? roomFour() : bandName()),
    el("g", { class: "symbol" }, art === "fox" ? fox() : pick()),
  );
}
