# Keeping the cameras working

Public streams stop, restart under new video IDs, turn private or disable embedding without warning. The site is static, so a check only reaches visitors after the data is rebuilt **and** deployed.

## Commands

```bash
npm run maintain                          # check every stream, guard the result, rebuild + all tests. Never deploys.
npm run maintain -- --no-build            # check + guards only
npm run maintain -- --only JP,some-id     # spot check some countries or cameras
npm run maintain -- --mark-published      # after you deploy by hand: records it for the 3-day reminder
npm run verify:youtube                    # report only, changes nothing
npm run test:maintenance                  # fixture tests for the checker and the runner (also part of npm run build)
```

Then publish as usual (merge into `main` and push; Cloudflare builds and deploys it), and run `npm run maintain -- --mark-published`.

## How it works

| Piece | File | Job |
| --- | --- | --- |
| Rules (pure, tested) | `scripts/lib/youtube-check.mjs` | Fetching with timeout (25 s), 3 tries, exponential backoff, `Retry-After`. Classifying a watch page as live / offline / scheduled / removed (deleted or private) / unknown (rate-limited, bot check, unclear). Replacement decisions. |
| Checker | `scripts/verify-youtube.mjs` | Checks each listed camera, writes status, `lastChecked`, embedding, live start, `streamTitle`. Unknown results change nothing: the camera keeps its last result and date. Stops after 5 refusals in a row. Writes a summary JSON. |
| Runner | `scripts/maintain-cameras.mjs` | Lock (one run at a time), backup, checker, guards, build, optional publish. Log in `.cache/maintenance/log.jsonl`. |
| Freshness | `src/lib/freshness.mjs` | A "live" result older than 7 days is shown as *Availability unknown* (no live badge, no BroadcastEvent). Dated sentences keep the real result. |
| Scheduler (Windows) | `scripts/schedule-maintenance.ps1` | Shows or (with `-Register`) creates a daily Task Scheduler job running `npm run maintain`. Not registered. |
| Scheduler (GitHub) | `.github/workflows/check-cameras.yml` | Inactive (no repository yet). Runs the same runner and opens a **pull request**; never pushes to the default branch. |

### Guards (the runner restores the previous data if any fails)

- the checker failed, or its summary is missing or marked suspicious (more than 35 % of checked cameras newly not live);
- `cameras.json` is not valid JSON;
- camera count, ID or order changed;
- `listed`, `verificationStatus`, `locationVerified`, `countryCode`, `citySlug`, `name`, `category` or coordinates changed;
- a video ID changed without an accepted replacement;
- more than `MAX_FLIP_SHARE` (20 %) of live cameras turned offline in one run;
- the build or any test failed (`validate-data`, `test-indexing`, `test-camera-check`, `astro build`, `test-dist`, `test-routes`, `check-sitemaps`, `test-seo-editorial`).

Exit codes: 0 ok, 1 failed and restored, 3 another run is active, 4 ok but fewer than half the cameras could be checked.

### When a deploy is worthwhile

`needsPublish` is true when a status, embedding permission or video ID changed, or when the last recorded publish is 3 days old (`PUBLISH_EVERY_DAYS`). Without new deploys, live badges disappear 7 days after the last check, so the site under-claims rather than over-claims.

## Replacement streams

A channel that restarts a stream gets a new video ID. `decideReplacement` returns:

- **reject**: different channel, not live (recording), removed or private, embedding disabled, reuse/re-streaming ban, or the ID is already used by another camera;
- **review**: geo-restricted, no recorded owner title to compare, or a different title. The same channel alone is never enough;
- **accept**: same channel, identical owner title (normalised), live, embeddable, worldwide, no reuse ban.

Accepted candidates are applied only with `--accept-safe-replacements` (off by default; owner approval needed). Everything else goes to `docs/cameras/review-queue.json` with the evidence: previous ID, candidate ID and title, recorded title, channel, state, embeddable, reasons, check time. Applying one keeps the camera's ID, URL, name and location; only `youtubeVideoId`, `sourceUrl`, dates and the note change. When a person confirms by hand, compare a live frame with the old thumbnail before swapping.

## Work through the queue

| Problem | What to do |
| --- | --- |
| Suggested stream, decision "review" | Compare the view (live frame vs old thumbnail) and the description. Same view: replace `youtubeVideoId` and `sourceUrl`, keep the camera ID. Different view: leave it; consider adding it as a new camera. Unsure: leave it in the queue. |
| Offline (the stream ended; the video still exists) | Keep the page with its offline notice and live alternatives for up to 14 days from the first offline check (`docs/cameras/review-queue.json` → `since`). Check the owner's channel for a same-view stream. After 14 days with none: remove (below). |
| Private | Treat like offline: owners often make a stream private while repairing a camera. 14-day rule as above. |
| Deleted (oEmbed 404, the video no longer exists) | Permanent: remove at once, without waiting 14 days, once the owner's channel has been checked for a same-view stream. |
| Removing a camera | Set `listed: false`. If another listed, live camera serves substantially the same visitor intent (same place and view direction, ideally the same operator), set `redirectTo` to its id and add the 301 to `public/_redirects` (Cloudflare) and to both `vercel.json` files, with and without the trailing slash. `scripts/test-dist.mjs` checks that all three agree, that the target is listed and not itself redirected (no chain), and that no page or sitemap entry is left. Otherwise leave no `redirectTo`: the URL answers 404 with the site's 404 page. Example: `weston-super-mare-revo-kitchen` (video deleted) → `weston-super-mare-grand-pier-south` (same operator, same beach looking south, 600 m away). |
| Embedding disabled by the owner | Keep the page if it still helps visitors (verified place, link to YouTube, nearby embeddable cameras); it is left out of the video sitemap and VideoObject automatically. Never work around the restriction. |
| Duplicate | Keep the listing with the better description |

## Settings (environment variables, no secrets in the project)

| Variable | Default | Meaning |
| --- | --- | --- |
| `YOUTUBE_API_KEY` | unset | Optional **server** key for YouTube Data API v3 (owner must create it; never the site's browser key, which is referrer-restricted). About 16 of the 10,000 free daily units per full check. |
| `GLC_PUBLISH` | unset | Set to `vercel` to let `--publish` update the **Vercel emergency backup** (not production; production is Cloudflare, deployed by pushing `main`). Needs a logged-in, linked Vercel CLI. Owner approval needed. |
| `MAX_FLIP_SHARE` | `0.2` | Largest share of live cameras allowed to turn offline in one run |
| `PUBLISH_EVERY_DAYS` | `3` | Re-deploy reminder interval |
| `CHECK_PAUSE_MS` | `1200` | Pause between cameras in keyless mode |
| `MAINTAIN_STATE_DIR`, `CAMERAS_FILE`, `REVIEW_QUEUE_FILE`, `VERIFY_CMD`, `CHECK_SUMMARY_FILE` | project paths | Test overrides |

## Creating a restricted YouTube API key (optional, free)

This is a **second** key for the checker only. Never reuse the site's browser key (it is referrer-restricted and public).

1. Google Cloud Console → select (or create) a project → **APIs & Services → Library** → enable **YouTube Data API v3**. No billing account is needed for this API's free quota; do not add one.
2. **APIs & Services → Credentials → Create credentials → API key**. Name it e.g. `camera-checker`.
3. **Edit the key → API restrictions → Restrict key → YouTube Data API v3** only.
4. **Application restrictions → IP addresses**, and enter your connection's public IP if it is fixed. If it changes (most home connections), leave it at *None*; the API restriction above still limits what the key can do.
5. Store it only as a Windows user environment variable, never in the project:
   `[Environment]::SetEnvironmentVariable('YOUTUBE_API_KEY', '<key>', 'User')`, then sign out and in (or restart) so the scheduled task sees it.
6. Check: `npm run verify:youtube -- --only JP` should print `mode: api` in `.cache/maintenance/last-check.json` after the next `npm run maintain`.
7. To revoke: delete the key in Credentials and run `[Environment]::SetEnvironmentVariable('YOUTUBE_API_KEY', $null, 'User')`.

Quota: a full check uses about 16 of the 10,000 free units a day. **APIs & Services → Quotas** shows usage.

### Daily check on GitHub Actions (`.github/workflows/check-cameras.yml`)

The scheduled runs of 2026-12-26 and 2026-12-27 failed at "Check streams, validate and build" with
`Add the YOUTUBE_API_KEY secret first.`: the repository secret was never added, so no camera was checked and no pull
request was opened. To repair it (owner only; nothing in the project holds the key):

1. Create a **new** key used only for this workflow, as in steps 1–4 above (never the site's public browser key).
   - **API restrictions → Restrict key → YouTube Data API v3 only.** The key can then call nothing else.
   - **Application restrictions: None.** GitHub's runners have changing IP addresses, so an IP restriction would break
     the check; the API restriction above is what limits the key.
   - Optional, free and recommended: **APIs & Services → YouTube Data API v3 → Quotas** and lower *Queries per day*
     to about 1,000 units. A full check uses about 16, so a leaked key could not burn the whole 10,000-unit quota.
   - The key only reads public video data. It gives no access to the YouTube channel, Google account or billing.
2. GitHub → repository → **Settings → Secrets and variables → Actions → New repository secret**: name
   `YOUTUBE_API_KEY`, value the key. GitHub encrypts it, masks it in logs and does not pass it to workflows run from
   forks' pull requests. Never paste it into an issue, commit, chat or a workflow file.
   (Stricter option: create an *Environment* named `camera-check` limited to the `main` branch, put the secret there
   instead, and add `environment: camera-check` to the job, so only runs on `main` can read it.)
3. **Settings → Actions → General → Workflow permissions**: least privilege is enough here.
   - Leave the default on *Read repository contents and packages permissions*. The workflow file itself asks for only
     `contents: write` (to push its `camera-check/*` branch) and `pull-requests: write` (to open the PR), and that
     `permissions:` block applies to this workflow alone.
   - Tick **Allow GitHub Actions to create and approve pull requests**. GitHub requires it for `gh pr create` with the
     built-in token. The workflow never approves or merges its own pull request, and `main` should keep requiring a
     person to merge.
4. **Actions → Check cameras → Run workflow** (on `main`) to test at once instead of waiting for 04:17 UTC.
5. Expected result: a `camera-check/<date>` branch and a pull request "Camera check <date>" when any camera changed,
   or "No data change." in the log. Review the diff and `docs/cameras/review-queue.json`, then merge.

The workflow file is read from `main` for scheduled runs, so changes to it on a feature branch take effect only after
they are merged. If the key is revoked or the daily quota (10,000 units) is ever exceeded, no camera is changed: a
refused, rate-limited or unclear check keeps each camera's last result and date (header of `scripts/verify-youtube.mjs`).

## Resources and cost

- Keyless mode: two public requests per camera (oEmbed + watch page) plus a pause. A 3-camera run took 6 s, so a full run of 764 cameras is roughly 25–40 minutes. No cost.
- API mode: about 16 calls, a few seconds, within the free quota.
- Build: about 2–3 minutes locally; Cloudflare builds are within the Free plan. No paid services are used.

## Human editorial review (Phase 4)

1. Run `npm run review:build`. The default is a representative sample (2 per editorial batch). Use `--ids a,b` or `--all` for other sets.
2. Open `review/index.html` locally. It is not deployed. Tick each supported claim, watch the stream, and choose a decision and a moderation verdict.
3. Export, then run `npm run review:apply -- review-decisions-YYYY-MM-DD.json`. The script:
   - records an approval with unticked claims as "corrections";
   - logs corrections and rejections in `docs/cameras/human-review-log.json`.
4. Fix corrections through a new editorial batch, then review again.
5. If more than 20% of reviewed cameras need corrections or are rejected, review the rest of the affected batches in full before approving more.

Only `approved` with moderation `cleared` (and owner terms with no restriction) counts towards ads.