export const staticAssets = ["deck.css", "mark.svg", "light.svg"] as const;
export const sharedModules = [
  "launcher",
  "layout",
  "grid",
  "masks",
  "views",
] as const;
export const modules = ["app", "config", "skins", ...sharedModules] as const;
export const publicFiles = [
  "index.html",
  ...staticAssets,
  ...modules.map((name) => name + ".js"),
];
