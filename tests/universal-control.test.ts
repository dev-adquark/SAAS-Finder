import assert from "node:assert/strict";
import { test } from "node:test";
import { readConfig, reportApifyRun, reportCronRun, reportingCron, reportSpend, runCycle, scrub } from "../lib/universal-control/client";

const env = { UNIVERSAL_CONTROL_URL: "https://panel.example/", UNIVERSAL_SITE_ID: "s1", UNIVERSAL_API_KEY: "uce_test.secret" };
const cfg = readConfig(env)!;
const fake = () => {
  const calls: Array<{ path: string; body: any }> = [];
  const impl = (async (url: string, init: { body: string }) => { calls.push({ path: new URL(url).pathname.replace("/api/v1", ""), body: JSON.parse(init.body) }); return Response.json({}); }) as unknown as typeof fetch;
  return { calls, impl };
};

test("universal control connector: is off unless fully configured, and silent then", async () => {
    assert.equal(readConfig({}), null);
    const f = fake();
    await reportCronRun("x", true, null, f.impl);
    await reportSpend("p", 1, {}, null, f.impl);
    assert.equal(f.calls.length, 0);
});

test("universal control connector: never throws when the panel is unreachable", async () => {
    const down = (async () => { throw new Error("offline"); }) as unknown as typeof fetch;
    const r = await runCycle(cfg, { jobs: {}, fetchImpl: down });
    assert.equal(r.heartbeat, 0);
});

test("universal control connector: labels estimates, reports a billed Apify run once per id, ignores unfinished runs", async () => {
    const f = fake();
    await reportSpend("rightprice", 0.35, {}, cfg, f.impl);
    await reportApifyRun({ id: "r1", status: "RUNNING", usageTotalUsd: 1 }, cfg, f.impl);
    await reportApifyRun({ id: "r2", status: "SUCCEEDED", usageTotalUsd: 0.5 }, cfg, f.impl);
    assert.deepEqual(f.calls.map((c) => c.body.spend[0].provider), ["rightprice estimate", "apify"]);
    assert.equal(f.calls[1]!.body.spend[0].externalId, "apify-r2");
});

test("universal control connector: passes the cron response through and strips secrets from text", async () => {
    const wrapped = reportingCron("x", async () => new Response("ok", { status: 401 }));
    assert.equal((await wrapped()).status, 401);
    assert.doesNotMatch(scrub("a@b.com /x?token=abc"), /a@b|token=abc/);
});
