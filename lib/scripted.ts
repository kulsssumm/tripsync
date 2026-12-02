import { ALIASES, LISBON, PRICEY_AT } from "./catalog";
import { TAGS } from "./schemas";
import type { Slot, WishItem } from "./types";

export function slugify(s: string): string {
  return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
}

function norm(s: string): string {
  return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

/** Match free text against the built-in catalog by name or alias. */
export function matchCatalog(text: string, catalog: WishItem[] = LISBON): WishItem | null {
  const t = norm(text).trim();
  if (t.length < 3) return null;
  let best: { item: WishItem; len: number } | null = null;
  for (const item of catalog) {
    for (const a of ALIASES[item.id] ?? []) {
      const alias = norm(a);
      if (t.includes(alias) || (alias.length > 5 && alias.includes(t) && t.length > 4)) {
        if (!best || alias.length > best.len) best = { item, len: alias.length };
      }
    }
  }
  return best?.item ?? null;
}

const RULES: { re: RegExp; slot: Slot; cost: number; tags: string[]; fullDay?: boolean }[] = [
  { re: /club|bar|pub|nightlife|karaoke|dance/, slot: "evening", cost: 30, tags: ["nightlife", "alcohol"] },
  { re: /dinner|restaurant|food|eat|tasting|brunch|cafe|coffee|bakery/, slot: "evening", cost: 35, tags: ["food"] },
  { re: /seafood|fish|sushi/, slot: "evening", cost: 45, tags: ["food", "seafood"] },
  { re: /hike|trail|climb|trek/, slot: "morning", cost: 30, tags: ["hiking", "outdoors"], fullDay: true },
  { re: /beach|swim|surf|snorkel/, slot: "afternoon", cost: 18, tags: ["beach"] },
  { re: /museum|gallery|exhibit/, slot: "afternoon", cost: 14, tags: ["museum", "art"] },
  { re: /market|shop|boutique|thrift/, slot: "afternoon", cost: 15, tags: ["shopping"] },
  { re: /sunrise|dawn/, slot: "morning", cost: 0, tags: ["early", "views"] },
  { re: /sunset|view|lookout|rooftop/, slot: "evening", cost: 12, tags: ["views"] },
  { re: /day trip|island|excursion/, slot: "morning", cost: 50, tags: ["sights"], fullDay: true },
  { re: /temple|church|castle|palace|monument|tower|cathedral/, slot: "morning", cost: 14, tags: ["sights", "history"] },
  { re: /tour|walk|stroll/, slot: "morning", cost: 15, tags: ["walking"] },
  { re: /spa|massage|relax/, slot: "afternoon", cost: 50, tags: [] },
];

/** Offline guess for a place nobody has described to us. Always works, no API key needed. */
export function scriptedParse(text: string): WishItem {
  const clean = text.trim().replace(/\s+/g, " ").slice(0, 80);
  const t = norm(clean);
  const rule = RULES.find((r) => r.re.test(t));
  const cost = rule?.cost ?? 15;
  const tags = [...(rule?.tags ?? [])];
  if (cost >= PRICEY_AT && !tags.includes("pricey")) tags.push("pricey");
  const slot = rule?.slot ?? "afternoon";
  return {
    id: `custom-${slugify(clean) || "wish"}`,
    label: clean.charAt(0).toUpperCase() + clean.slice(1),
    area: "Anywhere",
    slot,
    slots: [slot],
    cost,
    fullDay: rule?.fullDay,
    tags,
    custom: true,
    blurb: "Added in their own words. Cost and timing are estimates.",
  };
}

export function cleanTags(tags: string[]): string[] {
  const allowed = new Set<string>(TAGS);
  return Array.from(new Set(tags.map((t) => t.toLowerCase()).filter((t) => allowed.has(t))));
}
