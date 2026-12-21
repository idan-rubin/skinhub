import type { Skin } from "./config.ts";

// A fictional Friday in Astoria. These examples ship in the static site.
export const skins: Skin[] = [
  {
    id: "kindergarten",
    title: "Kindergarten",
    art: "fox",
    size: "wide",
    x: 0,
    y: 0,
    highlights: [
      "Room 4 needs a shoebox on Monday.",
      "Museum trip on Tuesday. Pack a lunch for Lucy.",
    ],
  },
  {
    id: "mom",
    title: "Mom",
    art: "nest",
    size: "medium",
    x: 4,
    y: 0,
    highlights: [
      "Mom’s coming at 6 to stay with Lucy.",
      "She can take Lucy to swim next Friday.",
    ],
  },
  {
    id: "portfolio",
    title: "Portfolio",
    art: "ginkgo",
    size: "small",
    x: 6,
    y: 0,
    highlights: [
      "College fund · $240 to this year’s goal",
      "Next deposit · $120 on Monday",
    ],
  },
  {
    id: "giving",
    title: "Giving",
    art: "heart",
    size: "small",
    x: 7,
    y: 0,
    highlights: [
      "The pantry needs rice and cooking oil.",
      "Drop off donations at the school gate Saturday, 9 to noon.",
    ],
  },
  {
    id: "swim",
    title: "Swim class",
    art: "fish",
    size: "small",
    x: 6,
    y: 1,
    highlights: [
      "Pick up Lucy at 5:15 by the side door.",
      "Next Friday’s class starts 15 minutes early.",
    ],
  },
  {
    id: "library",
    title: "Library",
    art: "book",
    size: "small",
    x: 7,
    y: 1,
    highlights: [
      "Frog and Toad is ready for pickup.",
      "The Astoria branch holds it through Saturday.",
    ],
  },
  {
    id: "restaurants",
    title: "Restaurants",
    art: "bowl",
    size: "medium",
    x: 0,
    y: 2,
    pinned: true,
    highlights: [
      "Dumplings after swim? 5 min from the pool.",
      "Little Dumpling · 31st Avenue",
      "Saved three weeks ago · Crispy dumplings, sauce on the side.",
    ],
    toggle: {
      label: "Lucy ate it",
      highlight: "Lucy ate the crispy dumplings.",
    },
  },
  {
    id: "today",
    title: "Today",
    art: "sunrise",
    size: "medium",
    x: 2,
    y: 2,
    pinned: true,
    highlights: [
      "Sign Lucy’s permission slip by 6 pm.",
      "Room 4 · Tuesday’s museum trip",
      "Mom arrives at 6 to stay with Lucy.",
    ],
    toggle: {
      label: "Slip signed",
      highlight: "Leave by 6:30 for soundcheck at 7.",
    },
  },
  {
    id: "band",
    title: "Band",
    art: "pick",
    size: "wide",
    x: 4,
    y: 2,
    highlights: [
      "Soundcheck at 7. Bring the spare bass cable.",
      "Tonight’s opener · Heart of Glass",
      "Bass comes in after eight bars.",
    ],
  },
];
