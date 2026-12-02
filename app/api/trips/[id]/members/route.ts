import { MemberInputSchema } from "@/lib/schemas";
import { cleanId, removeMember, upsertMember } from "@/lib/server/db";

export async function PUT(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  let body: { memberId?: string | null; member?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }
  const parsed = MemberInputSchema.safeParse(body.member);
  if (!parsed.success) return Response.json({ error: "Check your details and try again." }, { status: 400 });
  const res = await upsertMember(cleanId(id), body.memberId ?? null, parsed.data);
  if ("error" in res) return Response.json({ error: res.error }, { status: res.status });
  return Response.json({ memberId: res.id });
}

export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const memberId = new URL(req.url).searchParams.get("memberId");
  if (!memberId) return Response.json({ error: "Missing member" }, { status: 400 });
  await removeMember(cleanId(id), memberId);
  return Response.json({ ok: true });
}
