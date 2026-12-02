import { promises as fs } from "fs";
import os from "os";
import path from "path";
import { randomInt, randomUUID } from "crypto";
import type { Member, Trip, TripBundle } from "../types";

// Storage has two modes behind one interface:
//  - Upstash Redis (REST) when UPSTASH_REDIS_REST_URL/TOKEN or KV_REST_API_URL/TOKEN are set.
//    Use this when friends are on different networks, and on Vercel.
//  - A JSON file in ~/.tripsync/ otherwise. Zero setup, good for testing on your own Wi-Fi.

const REST_URL = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const REST_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const TTL = 60 * 60 * 24 * 60; // 60 days

export const storageMode: "redis" | "file" = REST_URL && REST_TOKEN ? "redis" : "file";
export const MAX_MEMBERS = 8;

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export function newTripId(): string {
  let s = "";
  for (let i = 0; i < 6; i++) s += ALPHABET[randomInt(ALPHABET.length)];
  return s;
}
export function newMemberId(): string {
  return randomUUID().slice(0, 8);
}
export function cleanId(id: string): string {
  return id.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
}

/* ------------------------------- redis mode ------------------------------- */

async function redis(cmd: (string | number)[]): Promise<unknown> {
  const r = await fetch(REST_URL!, {
    method: "POST",
    headers: { Authorization: `Bearer ${REST_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(cmd),
    cache: "no-store",
  });
  const j = (await r.json()) as { result?: unknown; error?: string };
  if (j.error) throw new Error(j.error);
  return j.result;
}

const tripKey = (id: string) => `ts:trip:${id}`;
const memKey = (id: string) => `ts:members:${id}`;

/* -------------------------------- file mode ------------------------------- */

const DIR = process.env.VERCEL ? "/tmp/tripsync" : path.join(os.homedir(), ".tripsync");
type FileShape = { trip: Trip; members: Record<string, Member> };
let chain: Promise<unknown> = Promise.resolve();
function serial<T>(fn: () => Promise<T>): Promise<T> {
  const run = chain.then(fn, fn);
  chain = run.catch(() => undefined);
  return run;
}
async function readFile(id: string): Promise<FileShape | null> {
  try {
    return JSON.parse(await fs.readFile(path.join(DIR, `${id}.json`), "utf8")) as FileShape;
  } catch {
    return null;
  }
}
async function writeFile(id: string, data: FileShape) {
  await fs.mkdir(DIR, { recursive: true });
  await fs.writeFile(path.join(DIR, `${id}.json`), JSON.stringify(data));
}

/* --------------------------------- public --------------------------------- */

export async function createTrip(trip: Trip, members: Member[] = []): Promise<void> {
  if (storageMode === "redis") {
    await redis(["SET", tripKey(trip.id), JSON.stringify(trip), "EX", TTL]);
    for (const m of members) await redis(["HSET", memKey(trip.id), m.id, JSON.stringify(m)]);
    if (members.length) await redis(["EXPIRE", memKey(trip.id), TTL]);
    return;
  }
  await serial(() => writeFile(trip.id, { trip, members: Object.fromEntries(members.map((m) => [m.id, m])) }));
}

export async function getBundle(id: string): Promise<TripBundle | null> {
  if (storageMode === "redis") {
    const raw = (await redis(["GET", tripKey(id)])) as string | null;
    if (!raw) return null;
    const flat = (await redis(["HGETALL", memKey(id)])) as unknown;
    const values: string[] = [];
    if (Array.isArray(flat)) for (let i = 1; i < flat.length; i += 2) values.push(flat[i] as string);
    else if (flat && typeof flat === "object") values.push(...(Object.values(flat) as string[]));
    const members = values.map((v) => JSON.parse(v) as Member).sort((a, b) => a.updatedAt - b.updatedAt);
    return { trip: JSON.parse(raw) as Trip, members };
  }
  const f = await readFile(id);
  if (!f) return null;
  return { trip: f.trip, members: Object.values(f.members).sort((a, b) => a.updatedAt - b.updatedAt) };
}

export async function upsertMember(
  tripId: string,
  memberId: string | null,
  input: Omit<Member, "id" | "updatedAt">,
): Promise<{ id: string } | { error: string; status: number }> {
  const bundle = await getBundle(tripId);
  if (!bundle) return { error: "Trip not found", status: 404 };
  const exists = memberId ? bundle.members.some((m) => m.id === memberId) : false;
  if (!exists && bundle.members.length >= MAX_MEMBERS) {
    return { error: `This trip is full (${MAX_MEMBERS} friends max).`, status: 409 };
  }
  const id = exists && memberId ? memberId : newMemberId();
  const member: Member = { ...input, id, updatedAt: Date.now() };
  if (storageMode === "redis") {
    await redis(["HSET", memKey(tripId), id, JSON.stringify(member)]);
    await redis(["EXPIRE", memKey(tripId), TTL]);
    return { id };
  }
  await serial(async () => {
    const f = await readFile(tripId);
    if (!f) return;
    f.members[id] = member;
    await writeFile(tripId, f);
  });
  return { id };
}

export async function removeMember(tripId: string, memberId: string): Promise<void> {
  if (storageMode === "redis") {
    await redis(["HDEL", memKey(tripId), memberId]);
    return;
  }
  await serial(async () => {
    const f = await readFile(tripId);
    if (!f) return;
    delete f.members[memberId];
    await writeFile(tripId, f);
  });
}
