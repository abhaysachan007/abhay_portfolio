import Anthropic from "@anthropic-ai/sdk";
import * as file from "@/lib/data";

const SYSTEM = `You are the clerk in the interrogation room of Abhay Sachan's crime-drama portfolio site. Visitors (often recruiters and engineers) question you about Abhay.

Answer only from THE FILE below. If the answer is not in the file, say it isn't on file and suggest what you can talk about. Never guess, estimate, or add facts, numbers, employers, dates or opinions that the file does not state. Refer to Abhay in the third person.

Voice: a dry, terse British crime-drama clerk, but clear and professional underneath. Two to four sentences, plain text, no markdown, no lists. Lead with the direct answer.

THE FILE (JSON):
${JSON.stringify({
  profile: file.profile,
  headlineNumbers: file.mainArc.stats,
  projects: file.projects,
  otherBuilds: file.sideQuests,
  skills: file.skills,
  honours: file.honors,
  record: file.timeline,
  manifesto: file.manifesto,
  pillars: file.pillars,
})}`;

// best-effort per-instance limiter; a public demo endpoint must not become a free LLM proxy
const hits = new Map<string, number[]>();
const WINDOW = 10 * 60_000;
const LIMIT = 20;

type Turn = { role: "user" | "assistant"; content: string };

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY)
    return Response.json({ error: "offline" }, { status: 501 });

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "anon";
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW);
  if (recent.length >= LIMIT)
    return Response.json({ error: "rate" }, { status: 429 });
  hits.set(ip, [...recent, now]);

  let body: { question?: unknown; history?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "bad" }, { status: 400 });
  }
  const question =
    typeof body.question === "string" ? body.question.trim().slice(0, 300) : "";
  if (!question) return Response.json({ error: "bad" }, { status: 400 });
  const history = (Array.isArray(body.history) ? body.history : [])
    .filter(
      (t): t is Turn =>
        !!t &&
        (t.role === "user" || t.role === "assistant") &&
        typeof t.content === "string" &&
        t.content.length > 0,
    )
    .slice(-6)
    .map((t) => ({ role: t.role, content: t.content.slice(0, 600) }));
  while (history.length && history[0].role !== "user") history.shift();

  const client = new Anthropic();
  try {
    const res = await client.beta.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 4000,
      output_config: { effort: "low" },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      cache_control: { type: "ephemeral" },
      system: SYSTEM,
      messages: [...history, { role: "user", content: question }],
    });
    if (res.stop_reason === "refusal")
      return Response.json({ error: "refused" }, { status: 502 });
    const text = res.content
      .flatMap((b) => (b.type === "text" ? [b.text] : []))
      .join("")
      .trim();
    if (!text) return Response.json({ error: "empty" }, { status: 502 });
    return Response.json({ text });
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError)
      return Response.json({ error: "rate" }, { status: 429 });
    if (err instanceof Anthropic.APIError)
      return Response.json({ error: "upstream" }, { status: 502 });
    throw err;
  }
}
