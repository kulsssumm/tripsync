import { DEALBREAKERS, catalogFor, POPULARITY } from "./catalog";
import { dow, fromDay, toDay } from "./dates";
import type {
  BudgetInfo,
  Dropped,
  Fairness,
  Member,
  PlacedItem,
  Plan,
  PlanDay,
  Slot,
  Trip,
  WindowResult,
  WishItem,
} from "./types";

// Everything here is deterministic. The AI layer only explains these decisions,
// it never picks dates, budgets or activities.

const SLOTS: Slot[] = ["morning", "afternoon", "evening"];

export function rankWeight(index: number): number {
  return [5, 4, 3, 2][index] ?? 1;
}

export function isFreeOn(m: Member, iso: string): boolean {
  const d = toDay(iso);
  return m.availability.some((r) => toDay(r.start) <= d && d <= toDay(r.end));
}

export function hasResponded(m: Member): boolean {
  return m.availability.length > 0;
}

/* ---------------------------------- dates --------------------------------- */

export function bestWindows(trip: Trip, members: Member[], limit = 3): WindowResult[] {
  const people = members.filter(hasResponded);
  if (people.length === 0) return [];
  const first = toDay(trip.windowStart);
  const lastStart = toDay(trip.windowEnd) - trip.days + 1;
  const all: (WindowResult & { startDay: number })[] = [];

  for (let s = first; s <= lastStart; s++) {
    const freeIds: string[] = [];
    const partial: { id: string; days: number }[] = [];
    const missingIds: string[] = [];
    let partialDays = 0;
    let weekendDays = 0;
    for (let k = 0; k < trip.days; k++) {
      const dw = dow(fromDay(s + k));
      if (dw === 0 || dw === 6) weekendDays++;
    }
    for (const m of people) {
      let n = 0;
      for (let k = 0; k < trip.days; k++) if (isFreeOn(m, fromDay(s + k))) n++;
      if (n === trip.days) freeIds.push(m.id);
      else {
        missingIds.push(m.id);
        if (n > 0) {
          partial.push({ id: m.id, days: n });
          partialDays += n;
        }
      }
    }
    const score = freeIds.length * 1000 + partialDays * 5 + weekendDays * 3 - (s - first) * 0.01;
    all.push({
      startDay: s,
      start: fromDay(s),
      end: fromDay(s + trip.days - 1),
      freeIds,
      partial,
      missingIds,
      weekendDays,
      score,
    });
  }

  all.sort((a, b) => b.score - a.score);
  const picked: (WindowResult & { startDay: number })[] = [];
  const gap = Math.max(1, Math.ceil(trip.days / 2));
  for (const w of all) {
    if (picked.every((p) => Math.abs(p.startDay - w.startDay) >= gap)) picked.push(w);
    if (picked.length >= limit) break;
  }
  return picked.map(({ startDay: _s, ...rest }) => rest);
}

/* ---------------------------------- plan ---------------------------------- */

type Cand = {
  item: WishItem;
  wants: { id: string; rank: number }[];
  value: number;
  objectors: string[];
};

function objectorsFor(item: WishItem, attendees: Member[]): string[] {
  return attendees
    .filter((m) =>
      m.dealbreakers.some((d) => {
        const def = DEALBREAKERS.find((x) => x.id === d);
        return def ? def.excludes.some((t) => item.tags.includes(t)) : false;
      }),
    )
    .map((m) => m.id);
}

function names(ids: string[], byId: Map<string, Member>): string {
  const n = ids.map((i) => byId.get(i)?.name ?? "Someone");
  if (n.length <= 1) return n[0] ?? "";
  if (n.length === 2) return `${n[0]} and ${n[1]}`;
  return `${n.slice(0, -1).join(", ")} and ${n[n.length - 1]}`;
}

export function buildPlan(trip: Trip, members: Member[], win: WindowResult): Plan {
  const responded = members.filter(hasResponded);
  const byId = new Map(members.map((m) => [m.id, m]));
  const attendees = responded.filter((m) => win.freeIds.includes(m.id));
  const nDays = trip.days;
  const nights = Math.max(1, nDays - 1);
  const baseline = nights * trip.lodgingPerNight + nDays * trip.foodPerDay;

  /* budget */
  const budgeted = attendees.filter((m) => m.budget > 0);
  const limiter = budgeted.length ? budgeted.reduce((a, b) => (b.budget < a.budget ? b : a)) : null;
  const groupBudget = limiter ? limiter.budget : 0;
  const unlimited = groupBudget === 0;
  const fits = (extra: number) => unlimited || baseline + extra <= groupBudget;

  /* candidates from attendees' wishlists */
  const cands = new Map<string, Cand>();
  for (const m of attendees) {
    m.wishlist.forEach((item, rank) => {
      const c = cands.get(item.id) ?? {
        item,
        wants: [],
        value: 0,
        objectors: objectorsFor(item, attendees),
      };
      c.wants.push({ id: m.id, rank });
      c.value += rankWeight(rank);
      cands.set(item.id, c);
    });
  }

  const allowed = (c: Cand) => c.objectors.length === 0;

  /* selection state */
  const chosen = new Map<string, { item: WishItem; filler: boolean; guaranteed: Set<string> }>();
  let spend = 0;
  const fullCap = Math.min(2, Math.max(0, nDays - 2));
  const countFull = () => [...chosen.values()].filter((c) => c.item.fullDay).length;
  const countSlot = (s: Slot) => [...chosen.values()].filter((c) => !c.item.fullDay && c.item.slot === s).length;
  const canAdd = (item: WishItem) => {
    if (chosen.has(item.id)) return false;
    const full = countFull() + (item.fullDay ? 1 : 0);
    if (item.fullDay && full > fullCap) return false;
    const room = nDays - full;
    for (const s of SLOTS) {
      const n = countSlot(s) + (!item.fullDay && item.slot === s ? 1 : 0);
      if (n > room) return false;
    }
    return true;
  };
  const add = (item: WishItem, filler: boolean, guaranteedFor?: string) => {
    const existing = chosen.get(item.id);
    if (existing) {
      if (guaranteedFor) existing.guaranteed.add(guaranteedFor);
      return;
    }
    chosen.set(item.id, { item, filler, guaranteed: new Set(guaranteedFor ? [guaranteedFor] : []) });
    spend += item.cost;
  };

  /* A. fairness first: everyone's best allowed pick, most constrained person first */
  const allowedCount = (m: Member) =>
    m.wishlist.filter((w) => cands.get(w.id) && allowed(cands.get(w.id)!)).length;
  const order = [...attendees].sort((a, b) => allowedCount(a) - allowedCount(b));
  for (const m of order) {
    const mine = m.wishlist.filter((w) => {
      const c = cands.get(w.id);
      return c && allowed(c);
    });
    const target = mine[0];
    if (!target) continue;
    if (chosen.has(target.id)) {
      add(target, false, m.id);
      continue;
    }
    for (const w of mine) {
      if (chosen.has(w.id)) {
        add(w, false, m.id);
        break;
      }
      if (canAdd(w) && fits(spend + w.cost)) {
        add(w, false, m.id);
        break;
      }
    }
  }

  /* B. fill by group value */
  const rest = [...cands.values()]
    .filter((c) => allowed(c) && !chosen.has(c.item.id))
    .sort(
      (a, b) =>
        b.value - a.value ||
        b.wants.length - a.wants.length ||
        (POPULARITY[b.item.id] ?? 0) - (POPULARITY[a.item.id] ?? 0),
    );
  for (const c of rest) {
    if (canAdd(c.item) && fits(spend + c.item.cost)) add(c.item, false);
  }

  /* C. a few suggested fillers so days are not empty */
  const fillerCap = Math.max(1, nDays);
  let fillers = 0;
  const pool = catalogFor(trip.destination)
    .filter((i) => !chosen.has(i.id) && objectorsFor(i, attendees).length === 0)
    .sort((a, b) => (POPULARITY[b.id] ?? 0) - (POPULARITY[a.id] ?? 0));
  for (const item of pool) {
    if (fillers >= fillerCap) break;
    if (canAdd(item) && fits(spend + item.cost)) {
      add(item, true);
      fillers++;
    }
  }

  /* dropped and split-off */
  const dropped: Dropped[] = [];
  const splitOff: Dropped[] = [];
  for (const c of cands.values()) {
    if (chosen.has(c.item.id)) continue;
    const wantedBy = c.wants.map((w) => w.id);
    if (!allowed(c)) {
      splitOff.push({
        item: c.item,
        wantedBy,
        objectors: c.objectors,
        reason: "dealbreaker",
        detail: `${names(c.objectors, byId)} ruled this out, so it stays off the group plan.`,
      });
    } else if (!fits(spend + c.item.cost)) {
      dropped.push({
        item: c.item,
        wantedBy,
        objectors: [],
        reason: "budget",
        detail: `About $${c.item.cost} each would push the trip past the $${groupBudget} group budget.`,
      });
    } else {
      dropped.push({
        item: c.item,
        wantedBy,
        objectors: [],
        reason: "room",
        detail: "There were not enough open slots once higher-ranked picks were placed.",
      });
    }
  }

  /* assign to days */
  const days: PlanDay[] = Array.from({ length: nDays }, (_, i) => ({
    index: i,
    date: fromDay(toDay(win.start) + i),
    area: "",
  }));
  const placed = new Map<string, PlacedItem>();
  const mk = (id: string): PlacedItem => {
    const ch = chosen.get(id)!;
    const c = cands.get(id);
    const wantedBy = c ? c.wants.map((w) => w.id) : [];
    const p: PlacedItem = { item: ch.item, wantedBy, guaranteedFor: [...ch.guaranteed], filler: ch.filler, why: [] };
    placed.set(id, p);
    return p;
  };

  const fullItems = [...chosen.values()].filter((c) => c.item.fullDay);
  const taken = new Set<number>();
  fullItems.forEach((c, k) => {
    let idx = Math.min(nDays - 1, 1 + 2 * k);
    while (taken.has(idx) && idx < nDays - 1) idx++;
    while (taken.has(idx) && idx > 0) idx--;
    taken.add(idx);
    days[idx].fullDay = mk(c.item.id);
    days[idx].area = c.item.area;
  });

  const remaining = [...chosen.values()].filter((c) => !c.item.fullDay).map((c) => c.item);
  const valueOf = (i: WishItem) => cands.get(i.id)?.value ?? 0.5;
  for (const day of days) {
    if (day.fullDay) continue;
    const areaScore = new Map<string, number>();
    for (const it of remaining) {
      if (it.area === "Anywhere") continue;
      areaScore.set(it.area, (areaScore.get(it.area) ?? 0) + valueOf(it) + 1);
    }
    const primary = [...areaScore.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
    day.area = primary;
    for (const s of SLOTS) {
      const prim = remaining.filter((i) => i.slot === s);
      const pool2 = prim.length ? prim : remaining.filter((i) => i.slots.includes(s));
      if (!pool2.length) continue;
      const score = (i: WishItem) =>
        valueOf(i) + (i.area === primary ? 100 : i.area === "Anywhere" ? 50 : 0);
      const best = pool2.reduce((a, b) => (score(b) > score(a) ? b : a));
      remaining.splice(remaining.indexOf(best), 1);
      day[s] = mk(best.id);
    }
  }
  for (const it of remaining) {
    dropped.push({
      item: it,
      wantedBy: cands.get(it.id)?.wants.map((w) => w.id) ?? [],
      objectors: [],
      reason: "room",
      detail: "It did not fit into any open time slot.",
    });
  }

  /* explanations per item */
  const activities = [...chosen.values()].reduce((s, c) => s + c.item.cost, 0);
  const total = baseline + activities;
  for (const day of days) {
    const items = [day.fullDay, day.morning, day.afternoon, day.evening].filter(Boolean) as PlacedItem[];
    for (const p of items) {
      const why: string[] = [];
      if (p.filler) {
        why.push("Suggested to fill the day. Nobody asked for it, but it clears every dealbreaker and the group budget.");
      } else {
        const k = p.wantedBy.length;
        why.push(`Wanted by ${names(p.wantedBy, byId)} (${k} of ${attendees.length}).`);
      }
      if (p.guaranteedFor.length) {
        why.push(`Included so ${names(p.guaranteedFor, byId)} gets the highest-ranked pick that works for everyone.`);
      }
      const sameArea = items.filter((o) => o !== p && o.item.area === p.item.area).length;
      if (!p.item.fullDay && p.item.area !== "Anywhere" && sameArea > 0) {
        why.push(`Grouped with other ${p.item.area} stops on this day to cut travel time.`);
      }
      if (p.item.fullDay) why.push("Takes the whole day, so it is spaced away from the other big outing.");
      why.push(
        p.item.cost === 0
          ? "Free."
          : unlimited
            ? `About $${p.item.cost} per person.`
            : `About $${p.item.cost} per person, inside the $${groupBudget} group budget.`,
      );
      p.why = why;
    }
  }

  /* fairness */
  const placedIds = new Set(placed.keys());
  const fairness: Fairness[] = responded.map((m) => {
    const attending = win.freeIds.includes(m.id);
    if (!attending) {
      return { memberId: m.id, attending, included: 0, total: m.wishlist.length, topPickIncluded: false, score: 0 };
    }
    let w = 0;
    let wAll = 0;
    let included = 0;
    m.wishlist.forEach((it, i) => {
      wAll += rankWeight(i);
      if (placedIds.has(it.id)) {
        w += rankWeight(i);
        included++;
      }
    });
    return {
      memberId: m.id,
      attending,
      included,
      total: m.wishlist.length,
      topPickIncluded: m.wishlist[0] ? placedIds.has(m.wishlist[0].id) : false,
      score: wAll ? Math.round((100 * w) / wAll) : 0,
    };
  });

  /* budget info */
  const budget: BudgetInfo = {
    groupBudget,
    limitingId: limiter?.id ?? null,
    headroom: budgeted
      .filter((m) => m.id !== limiter?.id && m.budget > groupBudget)
      .map((m) => ({ id: m.id, extra: m.budget - groupBudget })),
    baseline,
    activities,
    total,
    tooTight: !unlimited && baseline > groupBudget,
  };

  /* plain-language trade-offs */
  const decisions: string[] = [];
  const nResp = responded.length;
  decisions.push(
    win.freeIds.length === nResp
      ? `Everyone (${nResp} of ${nResp}) is free for the whole trip.`
      : `${win.freeIds.length} of ${nResp} are free for the whole trip. ${names(win.missingIds, byId)} can't make every day, so their wishes are not counted in this plan.`,
  );
  if (limiter) {
    const richer = budget.headroom.length;
    decisions.push(
      `The plan is built around ${limiter.name}'s $${limiter.budget} limit.${
        richer ? ` ${names(budget.headroom.map((h) => h.id), byId)} could spend more, but staying inside the lowest limit means nobody overspends.` : ""
      }`,
    );
  }
  if (budget.tooTight) {
    decisions.push(
      `Lodging and food alone come to about $${baseline} per person, above the $${groupBudget} limit. Consider a shorter trip or cheaper lodging.`,
    );
  }
  for (const m of attendees) {
    const top = m.wishlist[0];
    if (!top || placedIds.has(top.id)) continue;
    const alt = m.wishlist.find((w) => placedIds.has(w.id));
    const blocked = splitOff.find((s) => s.item.id === top.id);
    const why = blocked
      ? `${names(blocked.objectors, byId)} ruled it out`
      : dropped.find((d) => d.item.id === top.id)?.reason === "budget"
        ? "it did not fit the group budget"
        : "there was no room";
    decisions.push(
      `${m.name}'s first pick (${top.label}) is out because ${why}.${alt ? ` Their pick that made it: ${alt.label}.` : ""}`,
    );
  }
  for (const s of splitOff.slice(0, 3)) {
    decisions.push(
      `${s.item.label} stays off the group plan. ${names(s.wantedBy, byId)} can still do it on their own during free time.`,
    );
  }

  return {
    window: win,
    attendees: attendees.map((m) => m.id),
    days,
    dropped,
    splitOff,
    fairness,
    budget,
    decisions,
  };
}

export function planFor(trip: Trip, members: Member[], windowIndex = 0): Plan | null {
  const wins = bestWindows(trip, members, 3);
  const win = wins[windowIndex] ?? wins[0];
  if (!win) return null;
  return buildPlan(trip, members, win);
}
