# Universal Control connection

Status: code added locally. Not deployed, and not connected to any panel.

## Environment variables (Vercel, Production, server-only)
| Name | Value |
|---|---|
| `UNIVERSAL_CONTROL_URL` | `https://universal-control-engine.vercel.app` |
| `UNIVERSAL_SITE_ID` | shown by the panel for this website |
| `UNIVERSAL_API_KEY` | shown once by the panel; mark it Sensitive |
| `UNIVERSAL_ENVIRONMENT` | `production` |
| `CRON_SECRET` | required; Vercel sends it to cron routes |

Until the first three are set the connector does nothing. The added cron runs every minute (needs a Vercel Pro plan).

## What the panel sees
Heartbeat, deployed commit, server errors (scrubbed, route pattern only), and success or failure of the cron jobs: `apify-sync`, `content-refresh`.
A run counts as failed when it throws or answers with HTTP 400 or higher; a failure reported inside a 200 answer is not detected.

## What the panel can do
`refresh-cache` only. Job payloads are ignored.

## API spend
Finished Apify runs with the amount Apify returned (when the site reads their status). Logo.dev is not reported.

## Not checked
Database status, email service status, visitor data.

## Turning it off
Remove `UNIVERSAL_API_KEY` and redeploy.
