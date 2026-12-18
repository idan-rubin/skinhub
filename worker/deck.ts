import { mount } from "../src/launcher.ts";
import { installSync } from "./sync.ts";
import { fromBands } from "./board.ts";

mount({
  defaults: fromBands,
  storage: installSync,
  pauseKey: "skin-deck-pause",
  viewKey: "skinhub.view",
  async load() {
    const response = await fetch("/api/tiles", { cache: "no-store" });
    if (!response.ok) throw Error("Highlights unavailable");
    return response.json();
  },
});
