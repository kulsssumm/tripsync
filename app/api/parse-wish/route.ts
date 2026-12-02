import { z } from "zod";
import { catalogFor } from "@/lib/catalog";
import { ParsedWishSchema } from "@/lib/schemas";
import { cleanTags, matchCatalog, scriptedParse, slugify } from "@/lib/scripted";
import { complete, extractJson, hasKey } from "@/lib/server/claude";
import { PRICEY_AT } from "@/lib/catalog";
import type { WishItem } from "@/lib/types";

const InputSchema = z.object({ text: z.string().trim().min(2).max(120), destination: z.string().max(60).default("") });

const SYSTEM = `You turn one friend's trip wish into structured JSON for a group trip planner.
Reply with ONLY a JSON object, no prose, with these keys:
label (string, short title), area (string, neighborhood or town, or "Anywhere"), slot ("morning" | "afternoon" | "evening"),
cost (number, estimated USD per person, 0 if free), fullDay (boolean, true only for all-day outings),
tags (array chosen only from: sights, history, crowds, food, music, shopping, art, museum, nightlife, alcohol, early, views, walking, hiking, seafood, beach, outdoors, water, culture).
Be realistic about cost. Never include any other keys.`;

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }
  const parsed = InputSchema.safeParse(body);
  if (!parsed.success) return Response.json({ error: "Type a place or activity." }, { status: 400 });
  const { text, destination } = parsed.data;

  // 1. Known places resolve instantly and identically for everyone.
  const known = matchCatalog(text, catalogFor(destination));
  if (known) return Response.json({ item: known, source: "catalog" });

  // 2. Live Claude, validated. Any failure falls through to the scripted guess.
  if (hasKey()) {
    try {
      const raw = await complete(SYSTEM, JSON.stringify({ destination, wish: text }), 300);
      const p = ParsedWishSchema.parse(extractJson(raw));
      const tags = cleanTags(p.tags);
      if (p.cost >= PRICEY_AT && !tags.includes("pricey")) tags.push("pricey");
      const label = p.label.trim();
      const item: WishItem = {
        id: `custom-${slugify(text) || "wish"}`,
        label: label.charAt(0).toUpperCase() + label.slice(1),
        area: p.area?.trim() || "Anywhere",
        slot: p.slot,
        slots: [p.slot],
        cost: Math.round(p.cost),
        fullDay: p.fullDay,
        tags,
        custom: true,
        blurb: "Described in their own words. Cost and timing are estimates.",
      };
      return Response.json({ item, source: "claude" });
    } catch {
      /* fall through */
    }
  }

  return Response.json({ item: scriptedParse(text), source: "scripted" });
}
