import { TripInputSchema } from "@/lib/schemas";
import { createTrip, newMemberId, newTripId } from "@/lib/server/db";
import { sampleTrip } from "@/lib/sample";
import { toDay } from "@/lib/dates";
import type { Member, Trip } from "@/lib/types";

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  const id = newTripId();

  if (body && typeof body === "object" && (body as { sample?: boolean }).sample) {
    const s = sampleTrip(id);
    const members: Member[] = s.members.map((m) => ({ ...m, id: newMemberId() }));
    await createTrip(s.trip, members);
    return Response.json({ id });
  }

  const parsed = TripInputSchema.safeParse(body);
  if (!parsed.success) return Response.json({ error: "Check the trip details and try again." }, { status: 400 });
  const t = parsed.data;
  const span = toDay(t.windowEnd) - toDay(t.windowStart) + 1;
  if (span < t.days) return Response.json({ error: "The date range is shorter than the trip." }, { status: 400 });
  if (span > 180) return Response.json({ error: "Keep the date range under 6 months." }, { status: 400 });

  const trip: Trip = {
    id,
    name: t.name,
    destination: t.destination,
    days: t.days,
    windowStart: t.windowStart,
    windowEnd: t.windowEnd,
    lodgingPerNight: t.lodgingPerNight,
    foodPerDay: t.foodPerDay,
    createdAt: Date.now(),
  };
  await createTrip(trip);
  return Response.json({ id });
}
