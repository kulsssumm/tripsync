"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import AvailabilityStrip from "@/components/AvailabilityStrip";
import MemberForm from "@/components/MemberForm";
import PlanView from "@/components/PlanView";
import { Button, Card, Header, Icon, IconDot, Section, Splash, inputCls } from "@/components/ui";
import { fmtRange } from "@/lib/dates";
import { hasResponded } from "@/lib/engine";
import { rememberTrip, useProfile } from "@/lib/profile";
import type { TripBundle } from "@/lib/types";

type Tab = "you" | "group" | "plan";
type Loaded = TripBundle & { storage: "redis" | "file" };

export default function TripPage() {
  const params = useParams<{ id: string }>();
  const tripId = String(params.id).toUpperCase();
  const storeKey = `tripsync:${tripId}`;
  const profile = useProfile();

  const [data, setData] = useState<Loaded | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [memberId, setMemberId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<Tab>("you");
  const [copied, setCopied] = useState(false);
  const picked = useRef(false);

  useEffect(() => {
    try {
      setMemberId(localStorage.getItem(storeKey));
    } catch {
      /* private mode */
    }
    setReady(true);
  }, [storeKey]);

  const load = useCallback(async () => {
    try {
      const r = await fetch(`/api/trips/${tripId}`, { cache: "no-store" });
      if (r.status === 404) {
        setError("We can’t find that trip. Check the code and try again.");
        return;
      }
      if (!r.ok) return;
      setData((await r.json()) as Loaded);
      setError(null);
    } catch {
      /* offline blip: keep the last data */
    }
  }, [tripId]);

  useEffect(() => {
    load();
    const t = setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, 4000);
    return () => clearInterval(t);
  }, [load]);

  useEffect(() => {
    if (data) rememberTrip({ id: data.trip.id, name: data.trip.name, destination: data.trip.destination });
  }, [data]);

  const me = data?.members.find((m) => m.id === memberId) ?? null;

  useEffect(() => {
    if (!ready || !data || picked.current) return;
    picked.current = true;
    setTab(me ? "plan" : "you");
  }, [ready, data, me]);

  async function share() {
    const url = `${location.origin}/t/${tripId}`;
    const text = `Join our trip on TripSync. Code ${tripId}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: data?.trip.name ?? "TripSync", text, url });
        return;
      } catch {
        /* cancelled: fall back to copy */
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link", url);
    }
  }

  if (error) {
    return (
      <main className="min-h-dvh">
        <Header back="/">
          <h1 className="mt-4 text-[32px] font-extrabold">Trip not found</h1>
        </Header>
        <div className="mx-auto max-w-xl px-6 pt-8">
          <p className="text-ink-2">{error}</p>
          <Link href="/" className="mt-6 inline-flex min-h-12 items-center rounded-full bg-ink px-6 font-semibold text-white">
            Back home
          </Link>
        </div>
      </main>
    );
  }

  if (!data || !profile.ready) return <Splash />;

  const { trip, members } = data;

  if (!profile.name) return <InviteSignIn tripName={trip.name} destination={trip.destination} onDone={profile.signIn} />;

  const answered = members.filter(hasResponded).length;
  const host = location.hostname;
  const isLocal = host === "localhost" || host === "127.0.0.1";

  return (
    <main className="min-h-dvh pb-10">
      <Header
        back="/"
        right={
          <button type="button" onClick={share} className="flex min-h-11 items-center gap-2 rounded-full bg-ink px-4 text-sm font-semibold text-white">
            <Icon name="share" size={18} /> {copied ? "Copied" : "Invite"}
          </button>
        }
      >
        <h1 className="mt-4 text-[30px] font-extrabold leading-tight">{trip.name}</h1>
        <p className="mt-1 text-ink/70">
          {trip.days} days in {trip.destination.split(",")[0]}, between {fmtRange(trip.windowStart, trip.windowEnd)}
        </p>
        <div className="mt-5 flex items-center gap-3">
          <span className="rounded-full bg-white/70 px-4 py-2 text-sm font-bold tracking-[0.2em]">{trip.id}</span>
          <span className="text-sm font-medium text-ink/70">
            {answered} of {members.length} answered
          </span>
        </div>
      </Header>

      <div className="mx-auto max-w-xl px-6">
        {isLocal ? (
          <p className="mt-6 rounded-2xl bg-peach-tint p-4 text-sm">
            You’re on <strong>localhost</strong>, so the invite link won’t open on other phones. For phones on the same Wi-Fi, use the “Network” address from your terminal. To
            invite friends anywhere, deploy the app.
          </p>
        ) : null}
        {data.storage === "file" && host.endsWith("vercel.app") ? (
          <p className="mt-6 rounded-2xl bg-coral-tint p-4 text-sm text-coral-deep">
            No database is connected, so trips can disappear. In Vercel, add Upstash Redis from the Storage tab and redeploy.
          </p>
        ) : null}

        <div role="tablist" aria-label="Trip sections" className="mt-6 grid grid-cols-3 gap-1 rounded-full bg-card p-1.5">
          {(
            [
              ["you", me ? "My answers" : "Join"],
              ["group", "Group"],
              ["plan", "Plan"],
            ] as [Tab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`min-h-11 rounded-full text-sm font-semibold transition-colors ${tab === id ? "bg-ink text-white" : "text-ink-2"}`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="mt-6">
          {tab === "you" ? (
            <MemberForm
              key={me?.id ?? "new"}
              trip={trip}
              member={me}
              defaultName={profile.name}
              onSaved={async (id) => {
                try {
                  localStorage.setItem(storeKey, id);
                } catch {
                  /* ignore */
                }
                setMemberId(id);
                await load();
                setTab("plan");
                window.scrollTo({ top: 0 });
              }}
            />
          ) : null}

          {tab === "group" ? (
            <div>
              <Section title="Who’s in" hint="Everyone answers on their own phone. This updates by itself.">
                <Card>
                  <ul className="space-y-4">
                    {members.map((m, i) => (
                      <li key={m.id} className="flex items-center gap-4">
                        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-bold text-white ${["bg-teal", "bg-coral", "bg-blue", "bg-ink"][i % 4]}`}>
                          {m.name.slice(0, 1).toUpperCase()}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold">
                            {m.name}
                            {m.id === memberId ? " (you)" : ""}
                          </span>
                          <span className="block text-sm text-ink-2">
                            {hasResponded(m) ? `${m.wishlist.length} wishes, ${m.budget ? `$${m.budget.toLocaleString()} budget` : "no budget set"}` : "Hasn’t answered yet"}
                          </span>
                        </span>
                        {hasResponded(m) ? <IconDot icon="check" tone="teal" size={30} /> : null}
                      </li>
                    ))}
                    {members.length === 0 ? <li className="text-ink-2">No one has joined yet. Tap Invite to send the link.</li> : null}
                  </ul>
                </Card>
              </Section>
              {members.length > 0 ? (
                <Section title="Who’s free when">
                  <AvailabilityStrip trip={trip} members={members} />
                </Section>
              ) : null}
              {!me ? (
                <Button onClick={() => setTab("you")} className="mt-6 w-full">
                  Add my answers
                </Button>
              ) : null}
            </div>
          ) : null}

          {tab === "plan" ? (
            <div>
              {!me ? (
                <Card className="flex items-start gap-4 bg-blue-tint">
                  <IconDot icon="plus" tone="blue" size={44} />
                  <div>
                    <p className="font-semibold">You’re just looking</p>
                    <p className="mt-0.5 text-sm text-ink-2">Add your dates and wishlist so the plan includes you.</p>
                    <Button onClick={() => setTab("you")} className="mt-3">
                      Add my answers
                    </Button>
                  </div>
                </Card>
              ) : null}
              <PlanView trip={trip} members={members} meId={memberId} />
            </div>
          ) : null}
        </div>
      </div>
    </main>
  );
}

function InviteSignIn({ tripName, destination, onDone }: { tripName: string; destination: string; onDone: (n: string) => void }) {
  const [name, setName] = useState("");
  return (
    <main className="min-h-dvh">
      <header className="rounded-b-[56px] bg-peach px-6 pb-12 pt-[calc(env(safe-area-inset-top)+48px)]">
        <div className="mx-auto max-w-xl">
          <span className="text-lg font-extrabold">TripSync</span>
          <p className="mt-8 text-ink/70">You’re invited to</p>
          <h1 className="mt-1 text-[36px] font-extrabold leading-tight">{tripName}</h1>
          <p className="mt-1 text-ink/70">{destination}</p>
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
        <p className="mt-1 text-sm text-ink-2">Friends will see it on the plan. No password needed.</p>
        <input id="name" className={`${inputCls} mt-4`} value={name} onChange={(e) => setName(e.target.value)} placeholder="Your first name" autoComplete="given-name" maxLength={30} autoFocus />
        <Button type="submit" disabled={!name.trim()} className="mt-4 w-full">
          Continue
        </Button>
      </form>
    </main>
  );
}
