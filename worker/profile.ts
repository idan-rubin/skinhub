// Public fixture for tests. A real build reads the owner's local profile instead.
// Identifiers are stable keys into a private catalog, never titles or URLs.
export const profile = {
  theater: "theater",
  route: "route",
  community: "community",
  city: "city",
  calendar: "calendar",
  trend: "trend",
  starter: "starter",
  preview: "preview",
  notes: "notes",
  studio: "studio",
  wordmark: "stage",
  tagline: "Arts and culture",
};
export type Profile = typeof profile;

export function parseProfile(input: unknown): Profile {
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw Error("Expected an owner profile");
  const result = { ...profile };
  const keys = Object.keys(profile) as (keyof Profile)[];
  if (Object.keys(input).length !== keys.length)
    throw Error("Unexpected profile fields");
  const seen = new Set(["template", "links", "small"]);
  for (const key of keys) {
    const value = (input as Record<string, unknown>)[key];
    if (typeof value !== "string" || !value.trim() || value.length > 40)
      throw Error("Invalid profile field: " + key);
    if (key !== "wordmark" && key !== "tagline") {
      if (!/^[a-z][a-z0-9-]*$/.test(value) || seen.has(value))
        throw Error("Invalid or repeated catalog key: " + key);
      seen.add(value);
    }
    result[key] = value;
  }
  return result;
}
