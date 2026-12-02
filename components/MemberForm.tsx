"use client";

import { useState, type ReactNode } from "react";
import { Button, Card, Chip, Field, Icon, IconDot, inputCls } from "./ui";
import { DEALBREAKERS, catalogFor } from "@/lib/catalog";
import { fmtRange, toDay } from "@/lib/dates";
import type { Member, Range, Trip, WishItem } from "@/lib/types";

const BUDGET_PRESETS = [600, 900, 1200, 1500, 2000];

function Block({ icon, tone, title, hint, children }: { icon: string; tone: "teal" | "coral" | "peach" | "blue"; title: string; hint: string; children: ReactNode }) {
  return (
    <Card className="mt-4">
      <div className="flex items-start gap-4">
        <IconDot icon={icon} tone={tone} size={44} />
        <div className="min-w-0">
          <h3 className="text-lg font-bold leading-snug">{title}</h3>
          <p className="text-sm text-ink-2">{hint}</p>
        </div>
      </div>
      <div className="mt-4">{children}</div>
    </Card>
  );
}

export default function MemberForm({
  trip,
  member,
  defaultName,
  onSaved,
}: {
  trip: Trip;
  member: Member | null;
  defaultName: string;
  onSaved: (memberId: string) => void;
}) {
  const catalog = catalogFor(trip.destination);
  const [name, setName] = useState(member?.name ?? defaultName);
  const [ranges, setRanges] = useState<Range[]>(member?.availability ?? []);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [budget, setBudget] = useState<string>(member?.budget ? String(member.budget) : "");
  const [wishlist, setWishlist] = useState<WishItem[]>(member?.wishlist ?? []);
  const [dealbreakers, setDealbreakers] = useState<string[]>(member?.dealbreakers ?? []);
  const [wishText, setWishText] = useState("");
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rangeError, setRangeError] = useState<string | null>(null);

  function addRange(r?: Range) {
    const start = r?.start ?? from;
    const end = r?.end ?? (to || from);
    if (!start) return setRangeError("Pick a start date.");
    if (toDay(end) < toDay(start)) return setRangeError("The end date is before the start date.");
    if (toDay(start) < toDay(trip.windowStart) || toDay(end) > toDay(trip.windowEnd)) {
      return setRangeError(`Stay inside ${fmtRange(trip.windowStart, trip.windowEnd)}.`);
    }
    setRangeError(null);
    setRanges((rs) => [...rs, { start, end }].sort((a, b) => toDay(a.start) - toDay(b.start)));
    setFrom("");
    setTo("");
  }

  function toggleWish(item: WishItem) {
    setWishlist((w) => (w.some((x) => x.id === item.id) ? w.filter((x) => x.id !== item.id) : w.length >= 8 ? w : [...w, item]));
  }

  function move(i: number, dir: -1 | 1) {
    setWishlist((w) => {
      const j = i + dir;
      if (j < 0 || j >= w.length) return w;
      const copy = [...w];
      [copy[i], copy[j]] = [copy[j], copy[i]];
      return copy;
    });
  }

  async function addCustom() {
    const text = wishText.trim();
    if (text.length < 2 || adding) return;
    setAdding(true);
    setError(null);
    try {
      const r = await fetch("/api/parse-wish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, destination: trip.destination }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Couldn’t read that.");
      const item = j.item as WishItem;
      setWishlist((w) => (w.some((x) => x.id === item.id) || w.length >= 8 ? w : [...w, item]));
      setWishText("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn’t read that.");
    } finally {
      setAdding(false);
    }
  }

  async function save() {
    setError(null);
    if (!name.trim()) return setError("Add your name so friends know who’s who.");
    if (ranges.length === 0) return setError("Add at least one stretch of dates you’re free.");
    setSaving(true);
    try {
      const r = await fetch(`/api/trips/${trip.id}/members`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          memberId: member?.id ?? null,
          member: { name: name.trim(), availability: ranges, budget: Number(budget) || 0, wishlist, dealbreakers },
        }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Couldn’t save. Try again.");
      onSaved(j.memberId as string);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn’t save. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="pb-32">
      <h2 className="text-[22px] font-bold">{member ? "Your answers" : "Add your answers"}</h2>
      <p className="mt-1 text-sm text-ink-2">About two minutes. Change them anytime and the plan updates for everyone.</p>

      <Card className="mt-4">
        <Field label="Your name">
          <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} maxLength={30} autoComplete="given-name" />
        </Field>
      </Card>

      <Block icon="calendar" tone="teal" title="When are you free?" hint={`The trip is ${trip.days} days. Add every stretch you could go.`}>
        <div className="grid grid-cols-2 gap-3">
          <Field label="From">
            <input className={inputCls} type="date" min={trip.windowStart} max={trip.windowEnd} value={from} onChange={(e) => setFrom(e.target.value)} />
          </Field>
          <Field label="To">
            <input className={inputCls} type="date" min={from || trip.windowStart} max={trip.windowEnd} value={to} onChange={(e) => setTo(e.target.value)} />
          </Field>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="teal" onClick={() => addRange()}>
            Add dates
          </Button>
          <Button variant="ghost" onClick={() => addRange({ start: trip.windowStart, end: trip.windowEnd })}>
            I’m free the whole time
          </Button>
        </div>
        {rangeError ? <p className="mt-2 text-sm text-coral-deep">{rangeError}</p> : null}
        {ranges.length > 0 ? (
          <ul className="mt-3 space-y-2">
            {ranges.map((r, i) => (
              <li key={`${r.start}-${r.end}-${i}`} className="flex items-center justify-between rounded-2xl bg-teal-tint py-1 pl-4 pr-1 text-sm font-semibold text-teal-deep">
                <span>{fmtRange(r.start, r.end)}</span>
                <button type="button" className="flex min-h-11 min-w-11 items-center justify-center" onClick={() => setRanges((rs) => rs.filter((_, k) => k !== i))} aria-label={`Remove ${fmtRange(r.start, r.end)}`}>
                  <Icon name="x" size={18} />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </Block>

      <Block icon="wallet" tone="peach" title="Your budget" hint="Total for the trip, not counting flights. The plan stays under the lowest budget in the group.">
        <div className="relative">
          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-2">$</span>
          <input className={`${inputCls} pl-8`} type="number" inputMode="numeric" min={0} value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="1000" />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {BUDGET_PRESETS.map((b) => (
            <Chip key={b} on={budget === String(b)} onClick={() => setBudget(String(b))}>
              ${b.toLocaleString()}
            </Chip>
          ))}
        </div>
      </Block>

      <Block icon="map" tone="blue" title="Your wishlist" hint="Up to 8. Your first pick counts most, so put your must-do at the top.">
        {wishlist.length > 0 ? (
          <ol className="mb-4 space-y-2">
            {wishlist.map((w, i) => (
              <li key={w.id} className="flex items-center gap-2 rounded-2xl bg-cream py-2 pl-2 pr-1">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink text-sm font-bold text-white">{i + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{w.label}</span>
                  <span className="block truncate text-xs text-ink-2">
                    {w.area !== "Anywhere" ? `${w.area}, ` : ""}${w.cost}
                    {w.custom ? ", estimated" : ""}
                  </span>
                </span>
                <button type="button" className="flex min-h-11 min-w-9 items-center justify-center disabled:opacity-30" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ${w.label} up`}>
                  <Icon name="up" size={18} />
                </button>
                <button type="button" className="flex min-h-11 min-w-9 items-center justify-center disabled:opacity-30" onClick={() => move(i, 1)} disabled={i === wishlist.length - 1} aria-label={`Move ${w.label} down`}>
                  <Icon name="down" size={18} />
                </button>
                <button type="button" className="flex min-h-11 min-w-9 items-center justify-center text-coral-deep" onClick={() => toggleWish(w)} aria-label={`Remove ${w.label}`}>
                  <Icon name="x" size={18} />
                </button>
              </li>
            ))}
          </ol>
        ) : null}

        <div className="flex gap-2">
          <input
            className={inputCls}
            value={wishText}
            onChange={(e) => setWishText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addCustom();
              }
            }}
            placeholder={catalog.length ? "Type your own, like “a beach day”" : "A place or activity"}
            maxLength={120}
            aria-label="Add a place or activity"
          />
          <Button variant="secondary" onClick={addCustom} disabled={adding || wishText.trim().length < 2}>
            {adding ? "…" : "Add"}
          </Button>
        </div>

        {catalog.length > 0 ? (
          <>
            <p className="mt-5 text-sm font-semibold">Popular in {trip.destination.split(",")[0]}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {catalog.map((c) => (
                <Chip key={c.id} on={wishlist.some((w) => w.id === c.id)} onClick={() => toggleWish(c)}>
                  {c.label}
                </Chip>
              ))}
            </div>
          </>
        ) : null}
      </Block>

      <Block icon="x" tone="coral" title="Dealbreakers" hint="Anything that would ruin it for you. These stay off the group plan.">
        <div className="flex flex-wrap gap-2">
          {DEALBREAKERS.map((d) => (
            <Chip
              key={d.id}
              tone="coral"
              on={dealbreakers.includes(d.id)}
              onClick={() => setDealbreakers((x) => (x.includes(d.id) ? x.filter((y) => y !== d.id) : [...x, d.id]))}
            >
              {d.label}
            </Chip>
          ))}
        </div>
      </Block>

      <div className="fixed inset-x-0 bottom-0 z-20 bg-cream/95 px-6 pb-[calc(env(safe-area-inset-bottom)+14px)] pt-3 backdrop-blur">
        <div className="mx-auto max-w-xl">
          {error ? (
            <p role="alert" className="mb-2 text-sm font-medium text-coral-deep">
              {error}
            </p>
          ) : null}
          <Button onClick={save} disabled={saving} className="w-full">
            {saving ? "Saving…" : member ? "Save changes" : "Join the trip"}
          </Button>
        </div>
      </div>
    </div>
  );
}
