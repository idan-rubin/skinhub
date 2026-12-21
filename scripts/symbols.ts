import { el } from "./element.ts";

// A shared set of inks lets a motif appear on several tiles and in the dialog.
const inks = {
  ivory: ["#fffef5", "#fff0d3", "#f7ddb0"],
  fold: ["#fff4d8", "#ecc28b", "#ae6f3b"],
  gold: ["#fff2a1", "#ffcf4f", "#f08b0a"],
  amber: ["#ffe553", "#ffb316", "#ec6500"],
  coral: ["#ff6821", "#fe3715", "#e91f41"],
  leaf: ["#45ac42", "#14843b", "#005832"],
};

export function symbolPaints() {
  return el(
    "svg",
    { class: "visually-hidden", width: 0, height: 0, "aria-hidden": "true" },
    el(
      "defs",
      {},
      ...Object.entries(inks).map(([name, colors]) =>
        el(
          "linearGradient",
          { id: "ink-" + name, x2: "65%", y2: "100%" },
          ...colors.map((color, i) =>
            el("stop", { offset: i / 2, "stop-color": color }),
          ),
        ),
      ),
    ),
  );
}

function paper(d: string, ink: keyof typeof inks | `#${string}`, opacity = 1) {
  const fill = ink.startsWith("#") ? ink : "url(#ink-" + ink + ")";
  return el("path", { d, fill, opacity });
}
const eye = (cx: number, cy: number, r: number) =>
  el("circle", { cx, cy, r, fill: "#251f1b" });

const motifs = {
  nest: [
    // The mother’s neck and the chick nest behind the folded wing.
    paper("M59 31L75 42L70 23Z", "gold"),
    paper(
      "M73 22C73 5 52-5 34 8C19 19 4 41 5 59C6 84 28 101 57 97Q80 94 95 69C54 81 31 46 44 28C55 41 73 35 73 22Z",
      "ivory",
    ),
    paper("M44 28C27 40 25 71 52 86L95 69C54 81 31 46 44 28Z", "fold"),
    paper("M7 70C1 35 37-10 62 5C36-4-2 41 7 70Z", "#fff", 0.7),
    eye(61.5, 22.5, 2.25),
    paper("M55 48L47 47L53 54Z", "gold"),
    paper("M51 59C49 38 74 35 80 54Q84 69 95 69L87 78L51 70Z", "amber"),
    eye(60, 51, 1.85),
    paper(
      "M26 45C17 67 29 94 51 97Q74 100 95 69Q61 75 26 45Z",
      "#9c5720",
      0.28,
    ),
    paper("M26 45C18 82 53 125 95 69Q61 75 26 45Z", "ivory"),
    paper("M26 45Q61 75 95 69Q80 94 53 84Q37 77 26 45Z", "fold"),
    paper("M26 45Q61 73 95 69Q82 93 54 83Q39 77 26 45Z", "ivory"),
    paper("M26 45Q61 71 95 69Q61 74 26 45Z", "#fff"),
  ],
  ginkgo: [
    paper(
      "M49 88C49 55 43 32 41 15C52 8 67 11 76 22C62 40 54 65 52 88Z",
      "gold",
    ),
    paper("M42 15Q58 5 76 22Q59 8 42 15Z", "#fff4bf"),
    paper("M41 15Q51 28 50 82Z", "#c3580b", 0.32),
    paper("M50 85Q46 57 14 36C17 25 31 15 42 22Q49 45 50 85Z", "gold"),
    paper("M14 36Q24 14 42 22Q24 18 14 36Z", "#fff6bc"),
    paper("M14 36Q42 45 49 81Z", "#cf640c", 0.45),
    paper(
      "M48 89C46 66 25 56 2 58Q1 41 13 38Q44 52 50 83C49 62 61 43 76 28C86 24 99 40 98 56C74 54 56 65 53 89Z",
      "gold",
    ),
    paper(
      "M2 58Q31 52 45 76Q30 57 2 58ZM56 71Q69 51 98 56Q71 55 56 71Z",
      "#fff2ab",
    ),
    paper("M52 77Q60 41 84 28Q62 43 52 77Z", "#fff", 0.38),
  ],
  fish: [
    paper("M31 21Q41 12 58 16L43 28Z", "gold"),
    paper("M18 48Q14 58 19 70Q29 60 29 44Z", "gold"),
    paper("M2 46Q12 38 30 44L25 52Q14 54 2 46Z", "gold"),
    paper(
      "M17 53C31 43 34 21 61 16Q84 9 98 21L92 25L97 26Q86 48 53 47Q31 45 17 53Z",
      "amber",
    ),
    paper("M17 53C31 43 34 21 61 16C37 24 31 45 17 53Z", "#fff7ba", 0.77),
    paper("M69 15Q57 35 79 43L89 35Z", "#c35403", 0.33),
    paper("M69 15Q85 12 98 21L92 25L97 26Q90 37 81 41Q60 35 69 15Z", "gold"),
    eye(80, 22, 3),
    paper(
      "M36 68C56 55 65 79 98 65C73 86 57 62 36 68ZM7 86C36 60 54 93 98 77C63 108 43 73 7 86Z",
      "ivory",
    ),
  ],
  book: [
    paper("M2 27L50 40L98 27V78Q73 68 50 83Q27 68 2 78Z", "fold"),
    paper("M59 70H74V93L66 87L59 93Z", "coral"),
    paper("M59 70H74V76L59 80Z", "#982038", 0.47),
    paper("M1 23Q35 16 50 37Q66 16 99 23V70Q63 63 50 82Q36 64 1 70Z", "ivory"),
    paper("M50 37Q66 16 99 23V70Q63 63 50 82Z", "fold"),
    paper("M5 22Q28 14 50 36Q68 15 95 22V61Q66 58 50 81Q35 58 5 61Z", "fold"),
    paper("M50 36Q37 11 6 20V56Q36 56 50 81Z", "ivory"),
    paper("M51 36Q64 11 94 20V56Q65 56 51 81Z", "ivory"),
    paper(
      "M6 20Q35 9 50 36Q33 14 6 20ZM51 36Q63 10 94 20Q65 14 51 36Z",
      "#fff",
    ),
    paper("M50 81L48 34L50 36L51 34Z", "#a1632f", 0.68),
  ],
  heart: [
    paper("M12 51A38 38 0 1 0 88 51A38 38 0 1 0 12 51", "fold"),
    paper("M12 50A38 38 0 1 0 88 50A38 38 0 1 0 12 50", "ivory"),
    paper(
      "M50 33C45 19 23 27 34 40Q37 44 50 55Q63 44 66 40C77 27 55 19 50 33Z",
      "coral",
    ),
    paper("M50 76Q50 51 22 44Q19 70 50 76Q81 70 78 44Q50 51 50 76Z", "leaf"),
    paper(
      "M22 44Q30 65 50 76Q70 65 78 44Q65 60 50 76Q35 60 22 44Z",
      "#00392c",
      0.23,
    ),
  ],
  sunrise: [
    paper("M21 57C17 18 64 12 73 46L44 69Z", "amber"),
    paper("M21 57C17 18 64 12 73 46C63 14 18 21 21 57Z", "#ffec9c"),
    paper("M21 53Q35 52 43 62Q60 48 73 44L44 69Z", "#bb4a00", 0.34),
    paper("M1 57Q22 48 43 64Q71 36 99 42Q71 43 43 81Q22 57 1 57Z", "ivory"),
    paper("M1 57Q22 48 43 64Q71 36 99 42Q70 39 43 65Q21 50 1 57Z", "#fff"),
  ],
  bowl: [
    paper("M7 52Q48 31 93 52L50 68Z", "fold"),
    paper(
      "M55 57L79 6Q82 2 84 8L58 58ZM62 57L92 15Q96 12 97 18L65 59Z",
      "gold",
    ),
    paper("M75 14L80 16L78 20L73 18ZM87 22L92 25L89 29L84 26Z", "coral"),
    paper("M30 46Q39 19 53 23Q65 24 71 46Z", "ivory"),
    paper("M43 41L51 24L48 41ZM58 41L55 24L63 41Z", "fold"),
    paper("M10 53Q23 24 36 33Q47 39 48 56Z", "gold"),
    paper("M21 49L31 34L26 49ZM38 51L34 34L43 51Z", "amber"),
    paper("M40 54Q66 14 87 54Z", "ivory"),
    paper("M52 51L62 36L57 51ZM71 52L65 36L76 52Z", "fold"),
    paper("M31 82H69L67 93H33Z", "fold"),
    paper("M6 50H94Q87 88 50 88Q13 88 6 50Z", "ivory"),
    paper("M7 54H93L91 60H9Z", "#e55337"),
    paper("M6 50H94L93 54H7Z", "#fff9e9"),
    paper("M11 61Q37 92 81 74Q69 88 50 88Q22 88 11 61Z", "#bb6835", 0.14),
  ],
};

export function isPaperSymbol(art: string): art is keyof typeof motifs {
  return Object.hasOwn(motifs, art);
}

export function symbol(art: keyof typeof motifs) {
  return el(
    "svg",
    { class: "glyph", viewBox: "0 0 100 100", "aria-hidden": "true" },
    ...motifs[art],
  );
}
