import { z } from "zod";

export const TAGS = [
  "sights", "history", "crowds", "food", "music", "shopping", "art", "museum", "nightlife", "alcohol",
  "early", "views", "walking", "hiking", "seafood", "beach", "outdoors", "water", "culture", "pricey",
] as const;

const iso = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const slot = z.enum(["morning", "afternoon", "evening"]);

export const WishItemSchema = z.object({
  id: z.string().min(1).max(80),
  label: z.string().min(1).max(100),
  area: z.string().min(1).max(60),
  slot,
  slots: z.array(slot).min(1).max(3),
  cost: z.number().min(0).max(2000),
  fullDay: z.boolean().optional(),
  tags: z.array(z.string().max(30)).max(12),
  blurb: z.string().max(200).optional(),
  custom: z.boolean().optional(),
});

export const MemberInputSchema = z.object({
  name: z.string().trim().min(1).max(30),
  availability: z.array(z.object({ start: iso, end: iso })).max(20),
  budget: z.number().min(0).max(100000),
  wishlist: z.array(WishItemSchema).max(8),
  dealbreakers: z.array(z.string().max(20)).max(10),
});

export const TripInputSchema = z.object({
  name: z.string().trim().min(1).max(60),
  destination: z.string().trim().min(1).max(60),
  days: z.number().int().min(1).max(14),
  windowStart: iso,
  windowEnd: iso,
  lodgingPerNight: z.number().min(0).max(2000),
  foodPerDay: z.number().min(0).max(1000),
  sample: z.boolean().optional(),
});

// What the model may return when it reads a free-text wish.
export const ParsedWishSchema = z.object({
  label: z.string().min(1).max(80),
  area: z.string().max(40).optional(),
  slot,
  cost: z.number().min(0).max(500),
  fullDay: z.boolean().optional(),
  tags: z.array(z.string()).max(8),
});
