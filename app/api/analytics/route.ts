import { NextResponse } from "next/server";
import { isAutomatedAgent, MAX_BODY_BYTES, parseAnalyticsPayload } from "@/lib/analytics";
import { recordEvent } from "@/lib/record-event";

const _rl = new Map<string, { n: number; reset: number }>();
function rateLimit(ip: string): boolean {
  const now = Date.now();
  const r = _rl.get(ip);
  if (!r || now > r.reset) {
    if (_rl.size > 10_000) for (const [k, v] of _rl) if (now > v.reset) _rl.delete(k);
    _rl.set(ip, { n: 1, reset: now + 60_000 });
    return true;
  }
  if (r.n >= 20) return false;
  r.n++;
  return true;
}

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!rateLimit(ip)) return NextResponse.json({ ok: false, error: "rate_limited" }, { status: 429 });
  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) return NextResponse.json({ ok: false, error: "request_too_large" }, { status: 413 });
  let raw: string;
  try {
    raw = await req.text();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_request" }, { status: 400 });
  }
  const parsed = parseAnalyticsPayload(raw);
  if (!parsed.ok) return NextResponse.json({ ok: false, error: parsed.error }, { status: parsed.status });
  // Known automated agents are accepted but not stored. Storage failures are swallowed: the client
  // must never see analytics errors.
  if (isAutomatedAgent(req.headers.get("user-agent"), { emptyIsAutomated: false })) return NextResponse.json({ ok: true, stored: false }, { status: 202 });
  const stored = await recordEvent(parsed.record);
  return NextResponse.json({ ok: true, stored }, { status: 202 });
}
