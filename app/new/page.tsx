"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button, Card, Field, Header, Splash, inputCls } from "@/components/ui";
import { addDays, todayIso } from "@/lib/dates";
import { rememberTrip, useProfile } from "@/lib/profile";

export default function NewTrip() {
  const router = useRouter();
  const profile = useProfile();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "",
    destination: "Lisbon, Portugal",
    days: 5,
    windowStart: "",
    windowEnd: "",
    lodgingPerNight: 70,
    foodPerDay: 35,
  });

  // Dates are filled after mount so the server and phone agree on "today".
  useEffect(() => {
    setForm((f) => ({ ...f, windowStart: addDays(todayIso(), 30), windowEnd: addDays(todayIso(), 100) }));
  }, []);

  useEffect(() => {
    if (profile.ready && !profile.name) router.replace("/");
  }, [profile.ready, profile.name, router]);

  if (!profile.ready || !profile.name) return <Splash />;

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));
  const num = (v: string) => (v === "" ? 0 : Number(v));

  async function submit() {
    setBusy(true);
    setError(null);
    const body = { ...form, name: form.name.trim() || `${form.destination.split(",")[0]} trip` };
    try {
      const r = await fetch("/api/trips", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Couldn’t create the trip.");
      rememberTrip({ id: j.id, name: body.name, destination: body.destination });
      router.push(`/t/${j.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn’t create the trip.");
      setBusy(false);
    }
  }

  return (
    <main className="min-h-dvh pb-16">
      <Header back="/">
        <h1 className="mt-4 text-[32px] font-extrabold leading-tight">Plan a new trip</h1>
        <p className="mt-1 text-ink/70">You’ll get a code to send your friends.</p>
      </Header>

      <form
        className="mx-auto max-w-xl space-y-4 px-6 pt-8"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <Card className="space-y-4">
          <Field label="Trip name">
            <input className={inputCls} value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Spring break with the crew" maxLength={60} />
          </Field>
          <Field label="Where to" hint="Lisbon comes with a ready list of places. For any other city, friends type in the places they want.">
            <input className={inputCls} value={form.destination} onChange={(e) => set("destination", e.target.value)} required maxLength={60} />
          </Field>
          <Field label="How many days">
            <div className="flex items-center gap-3">
              <button type="button" className="h-12 w-12 rounded-full bg-peach text-xl font-bold" onClick={() => set("days", Math.max(1, form.days - 1))} aria-label="Fewer days">
                −
              </button>
              <span className="min-w-16 text-center text-2xl font-bold" aria-live="polite">
                {form.days}
              </span>
              <button type="button" className="h-12 w-12 rounded-full bg-peach text-xl font-bold" onClick={() => set("days", Math.min(14, form.days + 1))} aria-label="More days">
                +
              </button>
            </div>
          </Field>
        </Card>

        <Card className="space-y-4">
          <p className="font-semibold">Sometime between</p>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Earliest start">
              <input className={inputCls} type="date" value={form.windowStart} onChange={(e) => set("windowStart", e.target.value)} required />
            </Field>
            <Field label="Latest end">
              <input className={inputCls} type="date" value={form.windowEnd} onChange={(e) => set("windowEnd", e.target.value)} required />
            </Field>
          </div>
        </Card>

        <Card className="space-y-4">
          <p className="font-semibold">Rough costs per person</p>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Lodging a night ($)">
              <input className={inputCls} type="number" inputMode="numeric" min={0} value={form.lodgingPerNight} onChange={(e) => set("lodgingPerNight", num(e.target.value))} />
            </Field>
            <Field label="Food a day ($)">
              <input className={inputCls} type="number" inputMode="numeric" min={0} value={form.foodPerDay} onChange={(e) => set("foodPerDay", num(e.target.value))} />
            </Field>
          </div>
        </Card>

        {error ? <p className="rounded-2xl bg-coral-tint px-4 py-3 text-sm text-coral-deep">{error}</p> : null}
        <Button type="submit" disabled={busy || !form.windowStart} className="w-full">
          {busy ? "Creating…" : "Create trip"}
        </Button>
      </form>
    </main>
  );
}
