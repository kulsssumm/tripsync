"use client";

import { useEffect, useState } from "react";

// "Sign in" is just a name kept on this device. No passwords, no accounts.
const PROFILE = "tripsync:profile";
const TRIPS = "tripsync:trips";

export type SavedTrip = { id: string; name: string; destination: string; addedAt: number };

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* private mode */
  }
}

export function getName(): string {
  return read<{ name?: string }>(PROFILE, {}).name ?? "";
}
export function setName(name: string) {
  write(PROFILE, { name: name.trim().slice(0, 30) });
}
export function signOut() {
  try {
    localStorage.removeItem(PROFILE);
  } catch {
    /* ignore */
  }
}

export function getTrips(): SavedTrip[] {
  return read<SavedTrip[]>(TRIPS, []);
}
export function rememberTrip(t: Omit<SavedTrip, "addedAt">) {
  const list = getTrips().filter((x) => x.id !== t.id);
  const prev = getTrips().find((x) => x.id === t.id);
  write(TRIPS, [{ ...t, addedAt: prev?.addedAt ?? Date.now() }, ...list].slice(0, 20));
}
export function forgetTrip(id: string) {
  write(TRIPS, getTrips().filter((x) => x.id !== id));
}

/** Reads the profile after mount so server and first client render match. */
export function useProfile() {
  const [ready, setReady] = useState(false);
  const [name, setNameState] = useState("");
  useEffect(() => {
    setNameState(getName());
    setReady(true);
  }, []);
  return {
    ready,
    name,
    signIn: (n: string) => {
      setName(n);
      setNameState(n.trim());
    },
    signOut: () => {
      signOut();
      setNameState("");
    },
  };
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "?";
}
