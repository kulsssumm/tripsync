import { z } from "zod";
import { complete, hasKey } from "@/lib/server/claude";

const InputSchema = z.object({
  tripName: z.string().max(80),
  facts: z.array(z.string().max(400)).min(1).max(14),
});

const SYSTEM = `You write a short, friendly explanation of how a group trip plan was decided.
You are given FACTS that a deterministic planner already decided. Explain them in 3 to 4 plain sentences addressed to the group.
Use only the facts. Do not invent places, prices, dates or names. Do not change any number. Do not use em dashes.
Be fair and calm: say what was traded off and why, without blaming anyone.`;

export async function POST(req: Request) {
  if (!hasKey()) return Response.json({ text: null, source: "scripted" });
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ text: null, source: "scripted" });
  }
  const parsed = InputSchema.safeParse(body);
  if (!parsed.success) return Response.json({ text: null, source: "scripted" });
  try {
    const text = (await complete(SYSTEM, JSON.stringify(parsed.data), 400)).replace(/\s+/g, " ").trim();
    if (text.length < 20 || text.length > 900 || /—/.test(text)) throw new Error("rejected");
    return Response.json({ text, source: "claude" });
  } catch {
    return Response.json({ text: null, source: "scripted" });
  }
}
