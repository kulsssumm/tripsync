"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import AvailabilityStrip from "./AvailabilityStrip";
import { CARD_TONES, Card, Icon, IconDot, Ring, Section, TONE_BG, type Tone } from "./ui";
import { fmtDay, fmtRange } from "@/lib/dates";
import { bestWindows, buildPlan, hasResponded } from "@/lib/engine";
import type { Member, PlacedItem, Plan, PlanDay, Trip } from "@/lib/types";

function listNames(ids: string[], byId: Map<string, Member>): string {
  const n = ids.map((i) => byId.get(i)?.name ?? "Someone");
  if (n.length <= 1) return n[0] ?? "";
  if (n.length === 2) return `${n[0]} and ${n[1]}`;
  return `${n.slice(0, -1).join(", ")} and ${n[n.length - 1]}`;
}

export default function PlanView({ trip, members, meId }: { trip: Trip; members: Member[]; meId: string | null }) {
  const [pick, setPick] = useState(0);
  const responded = members.filter(hasResponded);
  const windows = useMemo(() => bestWindows(trip, members, 3), [trip, members]);
  const win = windows[Math.min(pick, Math.max(0, windows.length - 1))] ?? null;
  const plan = useMemo(() => (win ? buildPlan(trip, members, win) : null), [trip, members, win]);
  const byId = useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);
  const waiting = members.filter((m) => !hasResponded(m));

  if (responded.length === 0 || !win || !plan) {
    return (
      <Card className="mt-2 flex items-start gap-4">
        <IconDot icon="users" tone="peach" size={48} />
        <div>
          <h2 className="text-lg font-bold">Waiting for the first answers</h2>
          <p className="mt-1 text-sm text-ink-2">As soon as someone adds their dates, the best dates and a draft plan show up here and update live.</p>
        </div>
      </Card>
    );
  }

  return (
    <div className="pb-16">
      <Section
        title="Best dates"
        hint={
          waiting.length
            ? `${responded.length} of ${members.length} have answered. Still waiting on ${listNames(waiting.map((w) => w.id), byId)}.`
            : `All ${members.length} have answered.`
        }
      >
        <div role="radiogroup" aria-label="Date options" className="space-y-3">
          {windows.map((w, i) => {
            const on = w === win;
            return (
              <button
                key={w.start}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setPick(i)}
                className={`flex w-full items-center gap-4 rounded-[28px] p-4 text-left transition-colors ${on ? "bg-ink text-white" : "bg-card"}`}
              >
                <Ring
                  value={(w.freeIds.length / responded.length) * 100}
                  size={60}
                  stroke={5}
                  color={on ? "#f9be7c" : "#2b8a8e"}
                  track={on ? "rgba(255,255,255,0.2)" : "rgba(13,37,63,0.08)"}
                  label={`${w.freeIds.length} of ${responded.length} free`}
                >
                  <span className="text-sm font-bold">
                    {w.freeIds.length}/{responded.length}
                  </span>
                </Ring>
                <span className="min-w-0 flex-1">
                  <span className="block text-lg font-bold leading-tight">{fmtRange(w.start, w.end)}</span>
                  <span className={`block text-sm ${on ? "text-white/75" : "text-ink-2"}`}>
                    {i === 0 ? "Best match" : `Option ${i + 1}`}
                    {w.missingIds.length ? `. ${listNames(w.missingIds, byId)} can’t do every day` : ". Everyone can go"}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
        <div className="mt-4">
          <AvailabilityStrip trip={trip} members={members} window={win} />
        </div>
      </Section>

      <FairnessCards plan={plan} byId={byId} meId={meId} />
      <WhyPlan trip={trip} plan={plan} members={members} />
      <Itinerary plan={plan} byId={byId} />
      <BudgetCard trip={trip} plan={plan} byId={byId} />
      <SplitOff plan={plan} byId={byId} />
    </div>
  );
}

/* -------------------------------- fairness -------------------------------- */

function FairnessCards({ plan, byId, meId }: { plan: Plan; byId: Map<string, Member>; meId: string | null }) {
  return (
    <Section title="Everyone’s share" hint="How much of each person’s wishlist made it, with first picks counting most.">
      <div className="grid grid-cols-2 gap-4">
        {plan.fairness.map((f, i) => {
          const m = byId.get(f.memberId);
          const tone: Tone = CARD_TONES[i % CARD_TONES.length];
          const dark = tone === "peach";
          return (
            <div key={f.memberId} className={`flex min-h-52 flex-col rounded-[36px] p-5 ${TONE_BG[tone]}`}>
              <Ring
                value={f.attending ? f.score : 0}
                size={80}
                stroke={6}
                color={dark ? "#0d253f" : "#ffffff"}
                track={dark ? "rgba(13,37,63,0.15)" : "rgba(255,255,255,0.3)"}
                label={`${m?.name}: ${f.score} percent`}
              >
                <span className="text-lg font-bold">{f.attending ? `${f.score}%` : "–"}</span>
              </Ring>
              <span className="mt-auto pt-3">
                <span className="block truncate text-lg font-bold">
                  {m?.name}
                  {f.memberId === meId ? " (you)" : ""}
                </span>
                <span className="block text-sm opacity-85">
                  {f.attending ? `${f.included} of ${f.total} wishes${f.topPickIncluded ? ", #1 in" : ""}` : "Can’t do these dates"}
                </span>
              </span>
            </div>
          );
        })}
      </div>
    </Section>
  );
}

/* ------------------------------- why summary ------------------------------ */

function WhyPlan({ trip, plan, members }: { trip: Trip; plan: Plan; members: Member[] }) {
  const [text, setText] = useState<string | null>(null);
  const cache = useRef(new Map<string, string | null>());
  const facts = useMemo(() => {
    const byId = new Map(members.map((m) => [m.id, m]));
    return [
      `Trip: ${trip.days} days in ${trip.destination}, ${fmtRange(plan.window.start, plan.window.end)}.`,
      ...plan.decisions,
      `Estimated cost per person: $${plan.budget.total} (lodging and food $${plan.budget.baseline}, activities $${plan.budget.activities}).`,
      ...plan.fairness.filter((f) => f.attending).map((f) => `${byId.get(f.memberId)?.name}: ${f.included} of ${f.total} wishes included.`),
    ].slice(0, 14);
  }, [trip, plan, members]);
  const key = facts.join("|");

  useEffect(() => {
    if (cache.current.has(key)) {
      setText(cache.current.get(key) ?? null);
      return;
    }
    const t = setTimeout(async () => {
      try {
        const r = await fetch("/api/narrate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tripName: trip.name, facts }) });
        const j = await r.json();
        cache.current.set(key, j.text ?? null);
        setText(j.text ?? null);
      } catch {
        cache.current.set(key, null);
        setText(null);
      }
    }, 600);
    return () => clearTimeout(t);
  }, [key, facts, trip.name]);

  return (
    <Section title="Why this plan" hint="Dates, budget and picks come from fixed rules, so the same answers always give the same plan.">
      {text ? (
        <Card className="mb-3 bg-blue-tint">
          <p className="flex items-center gap-2 text-sm font-semibold text-ink">
            <Icon name="spark" size={16} /> Summary by Claude
          </p>
          <p className="mt-1">{text}</p>
        </Card>
      ) : null}
      <Card>
        <ul className="space-y-3">
          {plan.decisions.map((d, i) => (
            <li key={i} className="flex gap-3 text-sm">
              <span aria-hidden className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-coral" />
              <span>{d}</span>
            </li>
          ))}
        </ul>
      </Card>
    </Section>
  );
}

/* -------------------------------- itinerary ------------------------------- */

const SLOTS: { key: "morning" | "afternoon" | "evening"; label: string; icon: string; tone: Tone }[] = [
  { key: "morning", label: "Morning", icon: "sun", tone: "peach" },
  { key: "afternoon", label: "Afternoon", icon: "cloudsun", tone: "teal" },
  { key: "evening", label: "Evening", icon: "moon", tone: "blue" },
];

function Itinerary({ plan, byId }: { plan: Plan; byId: Map<string, Member> }) {
  return (
    <Section title="Day by day" hint="Tap “Why this?” to see who wanted a stop and what it traded off.">
      <div className="space-y-4">
        {plan.days.map((d) => (
          <DayCard key={d.index} day={d} byId={byId} />
        ))}
      </div>
    </Section>
  );
}

function DayCard({ day, byId }: { day: PlanDay; byId: Map<string, Member> }) {
  const rows = day.fullDay
    ? [{ label: "All day", icon: "map", tone: "coral" as Tone, p: day.fullDay }]
    : SLOTS.map((s) => ({ label: s.label, icon: s.icon, tone: s.tone, p: day[s.key] }));
  return (
    <Card>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-xl font-bold">Day {day.index + 1}</h3>
        <span className="text-sm text-ink-2">
          {fmtDay(day.date)}
          {day.area ? `, ${day.area}` : ""}
        </span>
      </div>
      <ul className="mt-4 space-y-4">
        {rows.map((r) => (
          <li key={r.label} className="flex gap-4">
            <IconDot icon={r.icon} tone={r.tone} size={44} />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-ink-2">{r.label}</p>
              {r.p ? <Stop p={r.p} byId={byId} /> : <p className="text-ink-2">Free time</p>}
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Stop({ p, byId }: { p: PlacedItem; byId: Map<string, Member> }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <p className="font-semibold leading-snug">{p.item.label}</p>
        <span className="shrink-0 text-sm font-medium">{p.item.cost === 0 ? "Free" : `$${p.item.cost}`}</span>
      </div>
      <p className="mt-0.5 text-sm text-ink-2">
        {p.filler ? <span className="rounded-full bg-peach-tint px-2 py-0.5 text-xs font-semibold text-ink">Suggested</span> : listNames(p.wantedBy, byId)}
      </p>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="min-h-10 text-sm font-semibold text-teal-deep">
        {open ? "Hide reasons" : "Why this?"}
      </button>
      {open ? (
        <ul className="mb-1 space-y-1.5 rounded-2xl bg-cream p-3 text-sm">
          {p.item.blurb ? <li className="text-ink-2">{p.item.blurb}</li> : null}
          {p.why.map((w, i) => (
            <li key={i}>{w}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

/* --------------------------------- budget --------------------------------- */

function BudgetCard({ trip, plan, byId }: { trip: Trip; plan: Plan; byId: Map<string, Member> }) {
  const b = plan.budget;
  const limiter = b.limitingId ? byId.get(b.limitingId) : null;
  const pct = b.groupBudget ? (b.total / b.groupBudget) * 100 : 0;
  return (
    <Section title="Budget" hint="Per person, not counting flights.">
      <Card>
        <div className="flex items-center gap-5">
          <Ring value={pct} size={104} stroke={9} color={b.tooTight ? "#e46472" : "#2b8a8e"} track="rgba(13,37,63,0.08)" label={`${Math.round(pct)} percent of the group limit`}>
            <span>
              <span className="block text-xl font-extrabold">${b.total}</span>
              <span className="block text-[11px] text-ink-2">{b.groupBudget ? `of $${b.groupBudget}` : "no limit"}</span>
            </span>
          </Ring>
          <div className="space-y-2 text-sm">
            <p className="flex items-center gap-2">
              <IconDot icon="wallet" tone="peach" size={30} /> Lodging and food ${b.baseline}
            </p>
            <p className="flex items-center gap-2">
              <IconDot icon="map" tone="teal" size={30} /> Activities ${b.activities}
            </p>
          </div>
        </div>
        <p className="mt-4 text-sm text-ink-2">
          {Math.max(1, trip.days - 1)} nights at ${trip.lodgingPerNight} and {trip.days} days of food at ${trip.foodPerDay}.
        </p>
        {limiter ? (
          <p className="mt-3 rounded-2xl bg-cream p-3 text-sm">
            {limiter.name} has the lowest budget, so the plan stays under ${b.groupBudget.toLocaleString()} for everyone.
            {b.headroom.length ? ` ${listNames(b.headroom.map((h) => h.id), byId)} can still upgrade their own room or dinners.` : ""}
          </p>
        ) : null}
        {b.tooTight ? (
          <p className="mt-3 rounded-2xl bg-coral-tint p-3 text-sm text-coral-deep">Lodging and food alone are above the group limit. Try a shorter trip or cheaper lodging.</p>
        ) : null}
      </Card>
    </Section>
  );
}

/* --------------------------- off the group plan --------------------------- */

function SplitOff({ plan, byId }: { plan: Plan; byId: Map<string, Member> }) {
  if (plan.splitOff.length === 0 && plan.dropped.length === 0) return null;
  return (
    <Section title="Left off the group plan" hint="Someone wanted these, but they didn’t fit. Some make good side plans.">
      <Card>
        <ul className="space-y-4">
          {plan.splitOff.map((s) => (
            <li key={s.item.id} className="flex gap-4">
              <IconDot icon="x" tone="coral" size={40} />
              <div>
                <p className="font-semibold leading-snug">{s.item.label}</p>
                <p className="text-sm text-ink-2">
                  Wanted by {listNames(s.wantedBy, byId)}. {listNames(s.objectors, byId)} ruled it out, so it works as a side plan.
                </p>
              </div>
            </li>
          ))}
          {plan.dropped.map((s) => (
            <li key={s.item.id} className="flex gap-4">
              <IconDot icon="info" tone="peach" size={40} />
              <div>
                <p className="font-semibold leading-snug">{s.item.label}</p>
                <p className="text-sm text-ink-2">
                  Wanted by {listNames(s.wantedBy, byId)}. {s.detail}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </Section>
  );
}
