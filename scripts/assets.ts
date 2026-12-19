// Both the builder and the local preview share a fixed asset list.
export const staticAssets = ["deck.css", "mark.svg", "light.svg"] as const;
export const modules = ["app", "layout", "grid", "config", "skins"] as const;
export const publicFiles = [
  "index.html",
  ...staticAssets,
  ...modules.map((name) => name + ".js"),
];
