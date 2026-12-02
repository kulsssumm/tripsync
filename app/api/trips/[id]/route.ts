import { cleanId, getBundle, storageMode } from "@/lib/server/db";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const bundle = await getBundle(cleanId(id));
  if (!bundle) return Response.json({ error: "Trip not found" }, { status: 404 });
  return Response.json({ ...bundle, storage: storageMode }, { headers: { "Cache-Control": "no-store" } });
}
