import Anthropic from "@anthropic-ai/sdk";

export function hasKey(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

export function modelName(): string {
  return process.env.ANTHROPIC_MODEL || "claude-haiku-5-5";
}

/** One short completion. Throws on timeout, API error or empty output so callers can fall back. */
export async function complete(system: string, user: string, maxTokens = 500): Promise<string> {
  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  const res = await client.messages.create(
    {
      model: modelName(),
      max_tokens: maxTokens,
      system,
      messages: [{ role: "user", content: user }],
    },
    { timeout: 8000, maxRetries: 0 },
  );
  const text = res.content
    .map((b) => (b.type === "text" ? b.text : ""))
    .join("")
    .trim();
  if (!text) throw new Error("empty response");
  return text;
}

export function extractJson(text: string): unknown {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("no json");
  return JSON.parse(text.slice(start, end + 1));
}
