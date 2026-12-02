import { LISBON } from "./catalog";
import { addDays, dow, todayIso } from "./dates";
import type { Member, Trip, WishItem } from "./types";

const pick = (...ids: string[]): WishItem[] =>
  ids.map((id) => LISBON.find((i) => i.id === id)).filter((x): x is WishItem => Boolean(x));

// First Monday at least ~8 weeks from today, so sample dates are always in the future.
function baseMonday(): string {
  let d = addDays(todayIso(), 56);
  while (dow(d) !== 1) d = addDays(d, 1);
  return d;
}

export function sampleTrip(id: string): { trip: Trip; members: Omit<Member, "id">[] } {
  const b = baseMonday();
  const r = (a: number, z: number) => ({ start: addDays(b, a), end: addDays(b, z) });
  const trip: Trip = {
    id,
    name: "Lisbon with the crew",
    destination: "Lisbon, Portugal",
    days: 5,
    windowStart: b,
    windowEnd: addDays(b, 41),
    lodgingPerNight: 70,
    foodPerDay: 35,
    createdAt: Date.now(),
  };
  const now = Date.now();
  const members: Omit<Member, "id">[] = [
    { name: "Ana", availability: [r(0, 13), r(15, 35)], budget: 1400, wishlist: pick("castelo", "fado", "sintra", "timeout", "sunrise"), dealbreakers: [], updatedAt: now },
    { name: "Ben", availability: [r(7, 22), r(28, 41)], budget: 900, wishlist: pick("pasteis", "tram28", "belem", "barcrawl", "oceanario"), dealbreakers: ["pricey"], updatedAt: now },
    { name: "Chris", availability: [r(10, 24)], budget: 1200, wishlist: pick("lx", "streetart", "timeout", "cascais", "sailing"), dealbreakers: ["early"], updatedAt: now },
    { name: "Dee", availability: [r(3, 9), r(16, 26)], budget: 1600, wishlist: pick("beach", "rooftop", "pinkstreet", "cooking", "ramiro"), dealbreakers: ["hiking"], updatedAt: now },
    { name: "Eli", availability: [r(12, 30)], budget: 1000, wishlist: pick("arrabida", "cascais", "belem", "sunrise", "barcrawl"), dealbreakers: ["seafood"], updatedAt: now },
  ];
  return { trip, members };
}
