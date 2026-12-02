"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Avatar, Button, CARD_TONES, Header, Icon, Ring, Row, Section, Splash, TONE_BG, inputCls } from "@/components/ui";
import { forgetTrip, getTrips, rememberTrip, useProfile, type SavedTrip } from "@/lib/profile";
import type { TripBundle } from "@/lib/types";

type Status = { answered: number; total: number; days: number };

export default function Home() {
  const profile = useProfile();
  if (!profile.ready) return <Splash />;
  if (!profile.name) return <SignIn onDone={profile.signIn} />;
  return <Dashboard name={profile.name} onSignOut={profile.signOut} />;
}

/* --------------------------------- sign in -------------------------------- */

function SignIn({ onDone }: { onDone: (name: string) => void }) {
  const [name, setName] = useState("");
  return (
    <main className="min-h-dvh">
      <header className="rounded-b-[56px] bg-peach px-6 pb-14 pt-[calc(env(safe-area-inset-top)+56px)]">
        <div className="mx-auto max-w-xl">
          <div className="flex gap-3">
            <span className="h-14 w-14 rounded-full bg-teal" />
            <span className="h-14 w-14 rounded-full bg-coral" />
            <span className="h-14 w-14 rounded-full bg-blue" />
          </div>
          <h1 className="mt-8 text-[44px] font-extrabold leading-[1.05]">TripSync</h1>
          <p className="mt-3 max-w-sm text-lg text-ink/80">One trip your whole group can say yes to.</p>
        </div>
      </header>
      <form
        className="mx-auto max-w-xl px-6 pt-10"
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) onDone(name);
        }}
      >
        <label htmlFor="name" className="text-[22px] font-bold">
          What’s your name?
        </label>
        <p className="mt-1 text-sm text-ink-2">Friends will see it on the plan. It’s saved on this phone, no password needed.</p>
        <input
          id="name"
          className={`${inputCls} mt-4`}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your first name"
          autoComplete="given-name"
          maxLength={30}
          autoFocus
        />
        <Button type="submit" disabled={!name.trim()} className="mt-4 w-full">
          Continue
        </Button>
      </form>
    </main>
  );
}

/* -------------------------------- dashboard ------------------------------- */

function Dashboard({ name, onSignOut }: { name: string; onSignOut: () => void }) {
  const router = useRouter();
  const [trips, setTrips] = useState<SavedTrip[]>([]);
  const [status, setStatus] = useState<Record<string, Status>>({});
  const [joining, setJoining] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const list = getTrips();
    setTrips(list);
    list.forEach(async (t) => {
      try {
        const r = await fetch(`/api/trips/${t.id}`, { cache: "no-store" });
        if (r.status === 404) {
          forgetTrip(t.id);
          setTrips((x) => x.filter((y) => y.id !== t.id));
          return;
        }
        const b = (await r.json()) as TripBundle;
        setStatus((s) => ({
          ...s,
          [t.id]: { answered: b.members.filter((m) => m.availability.length > 0).length, total: b.members.length, days: b.trip.days },
        }));
      } catch {
        /* offline: show the card without numbers */
      }
    });
  }, []);

  async function openSample() {
    setBusy(true);
    setError(null);
    try {
      const r = await fetch("/api/trips", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sample: true }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Couldn’t open the sample.");
      rememberTrip({ id: j.id, name: "Lisbon with the crew", destination: "Lisbon, Portugal" });
      router.push(`/t/${j.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn’t open the sample.");
      setBusy(false);
    }
  }

  const first = name.split(" ")[0];

  return (
    <main className="min-h-dvh pb-16">
      <Header
        right={
          <button type="button" onClick={onSignOut} className="flex min-h-11 min-w-11 items-center justify-center rounded-full" aria-label="Change name">
            <Icon name="logout" size={22} />
          </button>
        }
      >
        <div className="mt-6 flex items-center gap-5">
          <Avatar name={name} size={78} ring={trips.length ? Math.min(100, 30 + trips.length * 20) : 12} />
          <div className="min-w-0">
            <p className="truncate text-[28px] font-extrabold leading-tight">{name}</p>
            <p className="text-ink/70">
              {trips.length ? `${trips.length} trip${trips.length > 1 ? "s" : ""} in the works` : "Ready to plan a trip"}
            </p>
          </div>
        </div>
      </Header>

      <div className="mx-auto max-w-xl px-6">
        <Section title={`Let’s go, ${first}`}>
          <div className="space-y-3">
            <Row icon="plus" tone="coral" title="Plan a new trip" sub="Pick a place and dates, then invite friends" href="/new" />
            <Row icon="key" tone="peach" title="Join with a code" sub="Got a code from a friend?" onClick={() => setJoining((j) => !j)} />
            {joining ? (
              <form
                className="flex gap-2 pb-1 pl-[68px]"
                onSubmit={(e) => {
                  e.preventDefault();
                  const c = code.trim().toUpperCase();
                  if (c) router.push(`/t/${c}`);
                }}
              >
                <input
                  className={`${inputCls} uppercase tracking-[0.2em]`}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="CODE"
                  maxLength={8}
                  autoCapitalize="characters"
                  aria-label="Trip code"
                  autoFocus
                />
                <Button type="submit" disabled={!code.trim()}>
                  Join
                </Button>
              </form>
            ) : null}
            <Row icon="spark" tone="blue" title={busy ? "Opening…" : "Try the sample trip"} sub="Lisbon, five friends, clashing wishes" onClick={busy ? undefined : openSample} />
          </div>
          {error ? <p className="mt-3 rounded-2xl bg-coral-tint px-4 py-3 text-sm text-coral-deep">{error}</p> : null}
        </Section>

        <Section title="My trips">
          {trips.length === 0 ? (
            <p className="rounded-[28px] bg-card p-5 text-ink-2">No trips yet. Plan one, join a friend’s, or open the sample to see how it works.</p>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              {trips.map((t, i) => {
                const tone = CARD_TONES[i % CARD_TONES.length];
                const s = status[t.id];
                const pct = s && s.total ? Math.round((s.answered / s.total) * 100) : 0;
                const ringColor = tone === "peach" ? "#0d253f" : "#ffffff";
                const track = tone === "peach" ? "rgba(13,37,63,0.15)" : "rgba(255,255,255,0.3)";
                return (
                  <Link key={t.id} href={`/t/${t.id}`} className={`flex min-h-56 flex-col rounded-[36px] p-5 ${TONE_BG[tone]} transition-transform active:scale-[0.98]`}>
                    <Ring value={pct} size={84} stroke={6} color={ringColor} track={track} label={`${pct}% answered`}>
                      <span className="text-lg font-bold">{s ? `${pct}%` : "…"}</span>
                    </Ring>
                    <span className="mt-auto pt-4">
                      <span className="line-clamp-2 block text-lg font-bold leading-tight">{t.name}</span>
                      <span className="mt-1 block text-sm opacity-85">{s ? `${s.answered} of ${s.total} answered` : t.destination}</span>
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </Section>
      </div>
    </main>
  );
}
