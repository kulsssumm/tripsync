"use client";

import { dow, fmtDate, fromDay, isWeekend, toDay } from "@/lib/dates";
import { hasResponded, isFreeOn } from "@/lib/engine";
import type { Member, Trip, WindowResult } from "@/lib/types";

const CELL = 16;
const ROW = 34;

export default function AvailabilityStrip({ trip, members, window: win }: { trip: Trip; members: Member[]; window?: WindowResult | null }) {
  const first = toDay(trip.windowStart);
  const n = toDay(trip.windowEnd) - first + 1;
  const dates = Array.from({ length: n }, (_, i) => fromDay(first + i));
  const winOffset = win ? toDay(win.start) - first : 0;

  return (
    <div className="rounded-[28px] bg-card p-4">
      <div className="flex">
        <div className="w-20 shrink-0">
          <div style={{ height: 28 }} />
          {members.map((m) => (
            <div key={m.id} style={{ height: ROW }} className="flex items-center truncate pr-2 text-sm font-semibold">
              {m.name}
            </div>
          ))}
        </div>
        <div className="min-w-0 flex-1 overflow-x-auto" tabIndex={0} aria-label="Availability by day, scroll sideways">
          <div className="relative" style={{ width: n * CELL }}>
            <div className="relative" style={{ height: 28 }}>
              {dates.map((d, i) =>
                d.endsWith("-01") || i === 0 ? (
                  <span key={d} className="absolute top-0 whitespace-nowrap text-xs font-semibold text-ink-2" style={{ left: i * CELL }}>
                    {fmtDate(d, { month: "short" })}
                  </span>
                ) : dow(d) === 6 ? (
                  <span key={d} className="absolute bottom-0 text-[10px] text-ink-2/70" style={{ left: i * CELL }}>
                    {Number(d.slice(8))}
                  </span>
                ) : null,
              )}
            </div>
            {members.map((m) => (
              <div key={m.id} className="flex items-center" style={{ height: ROW }}>
                {dates.map((d) => {
                  const free = hasResponded(m) && isFreeOn(m, d);
                  return (
                    <span
                      key={d}
                      title={`${m.name}, ${fmtDate(d)}: ${free ? "free" : "busy"}`}
                      className={`block rounded-full ${free ? "bg-teal" : isWeekend(d) ? "bg-line/70" : "bg-line"}`}
                      style={{ width: CELL - 3, height: 20, marginRight: 3 }}
                    />
                  );
                })}
              </div>
            ))}
            {win ? (
              <div
                aria-hidden
                className="pointer-events-none absolute rounded-2xl border-[3px] border-coral bg-coral/10"
                style={{ left: winOffset * CELL - 4, width: trip.days * CELL + 5, top: 22, height: members.length * ROW + 10 }}
              />
            ) : null}
          </div>
        </div>
      </div>
      <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-2">
        <span className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded-full bg-teal" /> Free</span>
        <span className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded-full bg-line" /> Busy or no answer</span>
        {win ? <span className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded-md border-2 border-coral" /> Trip dates</span> : null}
      </p>
    </div>
  );
}
