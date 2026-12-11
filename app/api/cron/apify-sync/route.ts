import { reportingCron } from "@/lib/universal-control/client";
import { NextResponse } from "next/server";
import { requireCronSecret } from "@/lib/cron-auth";
import { boundedInt } from "@/lib/validation";
import { startSync, SyncError, syncConfigured } from "@/lib/sync/run";
import { advanceInBackground } from "@/lib/sync/schedule";
import { runAsTrigger } from "@/lib/sync/trigger-guard";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

// Daily tick (vercel.json) — a cheap check, not a retry trigger. Starts the current 31-day cycle's
// sync once (official crawl + G2 + Logo.dev); a failed cycle is never retried (SYNC.maxAttempts = 1)
// — it waits for the next cycle. Also advances any run already in progress. mode=advance only
// continues processing. Idempotent: the cycle key and the run lock prevent duplicate syncs, including
// across deployments.
async function runGET(req: Request) {
  if (!requireCronSecret(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!process.env.DATABASE_URL) return NextResponse.json({ error: "Database is not configured" }, { status: 503 });
  if (!syncConfigured()) {
    console.warn("[cron/apify-sync] SYNC_NOT_CONFIGURED: APIFY_API_TOKEN / LOGO_DEV_PUBLISHABLE_KEY not set — sync is disabled");
    return NextResponse.json({ ok: false, configured: false, note: "No sync source is configured (APIFY_API_TOKEN / LOGO_DEV_PUBLISHABLE_KEY); the automatic sync is disabled." }, { status: 200 });
  }
  const url = new URL(req.url);
  const hop = boundedInt(url.searchParams.get("hop"), 0, 0, 1000);
  if (url.searchParams.get("mode") === "advance") {
    advanceInBackground(hop);
    return NextResponse.json({ ok: true, mode: "advance" }, { status: 202 });
  }
  try {
    const r = await runAsTrigger("apify-sync:start", () => startSync({ trigger: "SCHEDULED" }));
    advanceInBackground();
    if (!r.started && r.reason) console.warn("[cron/apify-sync] SYNC_NOT_STARTED:", r.reason);
    return NextResponse.json({ ok: true, started: r.started, runId: r.run?.id ?? null, status: r.run?.status ?? null, reason: r.reason ?? null });
  } catch (e) {
    if (e instanceof SyncError) return NextResponse.json({ ok: false, error: e.message }, { status: 409 });
    console.error("[cron/apify-sync]", e instanceof Error ? e.name : "error");
    return NextResponse.json({ error: "Sync could not start" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  return GET(req);
}

export const GET = reportingCron("apify-sync", runGET);
