# 26 — Content, unverified cameras, CLS/LCP, privacy and email: progress report (2026-12-28)

Branch `feature/adsense-seo-quality-recovery` (follows doc 25). **Not merged, not deployed, no DNS change, AdSense review
not requested; ads stay disabled (`ADS.enabled: false`).** No result here guarantees indexing or AdSense approval.

## Summary: done, needs manual verification, unresolved

| Task | Status |
|---|---|
| 1–4 Research and improve the 161 priority cameras | **Started: 29 of 161 rewritten** from owners' stream descriptions plus cited sources. 132 remain |
| 5 Review the 23 unverified cameras | **Done**: all 23 live and embeddable on 2026-12-28. 2 withdrawn from search (noindex), 21 kept indexable without ads. Locations **not** marked verified: owner decision |
| 6 Mobile YouTube CLS | **Fixed**: the cause was found in a trace (inside the YouTube frame). CLS went from 0.269 to 0.000 on mobile and from 0.372 to 0.002 on desktop. Autoplay is unchanged |
| 7 Camera-page LCP | **Improved**: WebP previews are 41% smaller. Mobile LCP reaches about 2.7 s in normal runs, but 2.5 s is **not reliably met** in the lab (see 7) |
| 8 Privacy Policy and About | One inaccurate statement fixed. Ownership, retention and "team" details **need your answers** (see 8) |
| 9 Cloudflare Email Routing plan | **Written** (see 9). No DNS changed |
| 10 Search Console export instructions | **Written** (see 10) |
| 11 Compare historical noindex and redirect URLs | **Tool ready** (`npm run check:gsc-export`), tested on the 34 old rows. **Waiting for your exports** |
| 12 Full build and all tests | **Passed** (see 12) |

## 1–4. Camera content (batch 1)

Method: `docs/seo/editorial/batch-01-2026-12-28.json` holds the reviewed text, and `npm run apply:editorial -- <batch>`
applies it. For each camera:

- **description:** rewritten from the owner's own stream description (read 2026-12-28) and the cited sources only.
- **whatYouCanSee:** replaced only where the owner names the landmarks.
- **viewingTips:** new, optional. Practical advice that a source supports: owner schedules (aarti times, train
  timetable), chat-bot commands, cruise schedules, flight tracking, and comparisons with other cameras on the site.
  Where tips exist, they replace the generic category paragraph that was repeated across hundreds of pages.
- **sources:** new. Shown on the page under "Sources", with the owner's stream first and the review date.
- **editorialReviewedAt** and **contentUpdatedAt:** set to 2026-12-28, plus a dated line in `notes`.

**Not written:** text about the view that no source states. Some cameras stay under 90 words because their sources
support no more; that is deliberate. Tokyo Nishi-Azabu was skipped because its owner gives one line and no
other source confirms what the frame shows. Sumo tournament months were left out because current sources disagree.

| Measure (description + what you can see + tips) | Before | After batch 1 |
|---|---|---|
| Cameras under 60 words | 218 | 189 |
| Cameras with 90+ words | 72 | 88 |
| Cameras with cited sources | 0 | 29 |

Of the 29 rewritten cameras, 16 now reach 90+ words; the median went from 40 to 97 words. Validation now enforces
that tips have sources, that each source has a title and an https link, and that a review date is set. Tests check
that the tips and sources render and that the owner's stream is listed first.

**Next batches (manual):** the remaining 132 priority cameras are in `docs/seo/camera-content-queue-2026-12-28.csv`.
Once the GSC Performance export arrives, start with pages that already get impressions.

### Stream status corrections found during research

The project's own checker (`verify-youtube`) was applied to 3 cameras only:

- **tokyo-shibuya-scramble-crossing-ann:** the video is now private, so the camera is marked offline.
- **mount-washington-cog-railway-base:** offline (the stream is not live around the clock).
- **sapporo-chuo-ward-intersection:** replaced by the owner's new stream, which passed every safe-replacement rule
  (same channel, same title).

**Unresolved:** every other camera still shows "last checked 2026-12-24". GitHub has no `camera-check/*` branch or
pull request, so the daily workflow has not been producing results since the repo was re-created. Check GitHub →
Actions → "check-cameras" and Settings → Actions → "Allow GitHub Actions to create and approve pull requests".

## 5. The 23 unverified cameras

All 23 were live, embeddable and published by the named channel on 2026-12-28. None of them gets ads, VideoObject
markup or a map pin, because those already require verification. "Verified" on this site means a confirmed camera
position. Public sources below confirm some named venues, but not where a camera is mounted, so the flag is left
for you to set.

| Camera | Evidence | Decision |
|---|---|---|
| los-angeles-skid-row-cam-1 | Owner description is only chat rules. It films people on a Skid Row street, a sensitive setting | **Noindex**, still reachable. Your decision whether to keep it listed at all |
| sydney-harbour-visiontvaustralia | Owner description is only "Sydney Harbour". The verified McMahons Point camera covers the same harbour | **Noindex** until the position is verified |
| los-angeles-venice-beach-venice-v-hotel | Owner thanks the Venice V Hotel. The hotel is at 5 Westminster Ave, on Ocean Front Walk (hotel listings, Michelin guide) | Keep indexable. **Strong candidate to verify** |
| koh-samui-chaweng-bondi-aussie-bar | Venue listed at 169/1 Chaweng Beach Rd (several directories) | Keep. Candidate to verify |
| scottsville-kentucky-main-street-earthcam | Owner: camera on the Carpenter-Dent Building (1881) on the town square. Local history confirms a Carpenter-Dent drug store on the square; no address found | Keep. Candidate to verify with EarthCam's own page |
| roswell-new-mexico-earthcam | The Chaves County Magistrate Court is at 400 N. Virginia Ave. The Veterans Memorial Park was not found | Keep |
| melbourne-city-intersection, madrid-skyline-cuatro-torres | Owner text is generic and gives no position. **Each is the only camera in its city**: noindex would also noindex the city page | Keep. Replace with a verified camera in the same city when possible |
| sydney-harbour-webcamsydney-1, sittard-limburg-camera-2, warsaw-skyline-national-stadium, gaylord-snowman-cam-earthcam, bangkok-chao-phraya-river, los-angeles-venice-beach-north-boardwalk, paris-sacre-coeur-montmartre, kamakura-gallery-miyabi, madison-indiana-downtown-earthcam, new-orleans-balcony-view-earthcam, big-bear-lake, fukuoka-airport | Owner names the place but not the camera position. Pages already say the location is unconfirmed | Keep indexable, no ads |
| little-miami-bald-eagle-nest-3, great-lakes-bald-eagle-nest, north-carolina-wildlife | Wildlife cameras; owners withhold exact positions to protect the animals | Keep. These should stay unpinned by design |

## 6. Mobile CLS: cause and fix

- **Evidence:** a Lighthouse trace (`LayoutShift` events) showed two shifts of 0.135 each. Both were in the frame
  `youtube-nocookie.com/embed/…`, where one player element collapsed to 0×0 and came back about 90 ms later as the
  stream started. Main-frame CLS measured in the browser was 0.000. Lighthouse attributes iframe shifts to no node
  (mobile) or to the article (desktop), which explains the earlier confusion.
- **Fix:** `YouTubePlayer.astro` loads the same player, with the same autoplay rules and consent gate, into a
  `visibility: hidden` frame behind the preview image, with a "Loading the player from YouTube…" status. The frame is
  shown when YouTube's postMessage API (`enablejsapi=1`, the handshake used by YouTube's own iframe API) reports
  that the video is playing (plus 350 ms), or cued or paused when autoplay is blocked. A 6 s timeout after load (12 s
  if the frame never loads) shows it in any case.
- **Checks:**
  - With autoplay allowed, the live stream is visible and playing.
  - With autoplay blocked, YouTube's own play button is visible.
  - No stuck status text in either case.
  - Visitors no longer see the startup flicker. Nothing is delayed to dodge measurement: the player starts at
    exactly the same moment as before.

## 7. Performance (lab, Lighthouse 12, local production build)

Measurements alternated A (branch base c5a5869) and B (this branch) on the same machine. The laptop was on battery and
Lighthouse's CPU benchmark index varied from 436 to 3,584 between runs, so **compare A with B, not with absolute
targets**.

| Page | A score | B score | A CLS | B CLS | A LCP | B LCP |
|---|---|---|---|---|---|---|
| Times Square, mobile (3+3) | 74 | 80 | 0.269 | 0.000 | 3.15 s | 3.10 s |
| Times Square, desktop (2+2) | 75 | 95 | 0.372 | 0.002 | 1.64 s | 1.38 s |
| Jasna Góra, mobile (2+2) | 47 | 61 | 0.269 | 0.000 | 4.97 s | 4.96 s |

Earlier B runs on a faster machine state (benchmark about 1,960) scored 95, 95 and 79 on mobile, with LCP 2.67, 2.68
and 3.20 s.

- **LCP image:** the phone preview is now WebP, 77 KB instead of the 124 KB JPEG, with the same 640 px. Image load time
  fell from 1.67 s to 1.39 s. A sample of 41 cameras gave 2.63 MB of JPEG against 1.54 MB of WebP, and a WebP existed
  for every video with a JPEG. The JPEG stays as the fallback, and the step-down handler now also leaves WebP.
- **Not met / remaining:**
  - Mobile LCP is about 2.7–3.1 s, so the 2.5 s target is not met.
  - On a throttled CPU, render delay is about 1 s. The first layout of the page took 226 ms (unthrottled) for 697
    layout objects, which is worth profiling.
  - The 85 KB render-blocking stylesheet cannot simply be inlined: the largest page would exceed the 330 KB HTML
    budget, and I did not raise the budget.
  - The Jasna Góra page has a much slower FCP (3.2 s) than Times Square (1.8 s) and needs its own investigation.
- **Field data decides:** after a deployment, use PageSpeed Insights and the Search Console Core Web Vitals report
  (28-day field data). Lab scores here are indicative only.

## 8. Privacy Policy and About page

**Changed:** the Advertising section said Google's certified consent message "asks for your choice" in the EEA, UK
and Switzerland. That message is not set up yet, so the statement was untrue. While ads are off, the page now says:

- that no ads are shown;
- that the AdSense code is loaded only for site verification;
- that advertising storage is refused for every visitor (as `BaseLayout.astro` does);
- that ads will not be switched on in those regions before the consent message exists.

The policy date is now 28 December 2026.

**Needs your answers. Nothing is invented, so these are not written yet:**

1. **Who runs the site:** a person's name or a business name, the country, and optionally a postal address. GDPR
   requires the controller's identity.
2. **Google Analytics data retention:** 2 months or 14 months? It is shown in GA4 under Admin → Data collection and
   modification → Data retention.
3. **How long you keep emails** sent to the contact address.
4. **Hosting:** may the policy name Cloudflare (current host) and Vercel (standby) as processors of server logs?
5. **About page:** it says "a person on our team" verifies cameras. Is there a team, or is it one person? Name or
   pseudonym to show, and any relevant background? Do not add a biography that is not true.

## 9. Cloudflare Email Routing for contact@globelivecams.com (plan only, no DNS changed)

**Current DNS** (public lookup 2026-12-28):

- Nameservers are `hunts`/`marge.ns.cloudflare.com`, so the zone is on Cloudflare and Email Routing can be used.
- There is **no MX record**, so mail to contact@ is currently undeliverable.
- TXT: only `google-site-verification`.
- `_dmarc`: `v=DMARC1; p=quarantine; adkim=r; aspf=r; rua=mailto:dmarc_rua@onsecureserver.net`. The reporting address
  is at onsecureserver.net (a GoDaddy-run reporting service), probably left over from the registrar.

Steps (free; about 10 minutes; your approval needed because step 3 adds DNS records):

1. Cloudflare dashboard → globelivecams.com → Email → Email Routing → Get started.
2. Destination address: the private inbox that should receive the mail. Cloudflare emails it a verification link;
   click it.
3. Custom address `contact` → action "Send to an email" → that destination. Cloudflare then asks to add its records
   ("Add records and enable"):
   - 3 MX records (`route1/2/3.mx.cloudflare.net`);
   - an SPF TXT record (`v=spf1 include:_spf.mx.cloudflare.net ~all`).

   These records do not affect the website.
4. Test: send an email from another account to contact@globelivecams.com and check that it arrives.
5. Optional: add a catch-all rule, or a `privacy@` alias.

Notes:

- Email Routing only receives and forwards. Replies go out from your own mailbox address, so tell people that when
  you reply.
- Keep the existing DMARC record. If you do not use the onsecureserver.net reports, you may point `rua` to an address
  you read.
- **Rollback:** disable Email Routing in the same screen and delete the MX and SPF records it added.

## 10. Search Console exports to send

Do this in Search Console for the `globelivecams.com` property (domain property if available):

1. **Performance → Search results:**
   - Date: last 3 months.
   - Tick Total clicks, Total impressions, Average CTR and Average position.
   - Open the **Pages** tab, then Export → Download CSV.
   - Use this to prioritise the editorial queue.
2. **Indexing → Pages:** open each reason row, then Export → Download CSV for:
   - "Excluded by 'noindex' tag";
   - "Page with redirect";
   - "Crawled – currently not indexed";
   - "Discovered – currently not indexed";
   - "Not found (404)", if it appears.
3. **Indexing → Sitemaps:** a screenshot of the status of `sitemap.xml`.
4. **Experience → Core Web Vitals:** a screenshot of Mobile and Desktop. For a poor or "needs improvement" group, open
   it and export the example URLs.

Put the CSV files in a folder and run:
`npm run check:gsc-export -- <file1.csv> <file2.csv> --out docs/seo/gsc-export-check-<date>.csv`
(read-only).

The script sorts every URL into one of these classes:

- `indexable` or `indexable-not-in-map`;
- `intentional-noindex` or `accidental-noindex`;
- `redirect-ok` or `redirect-chain`;
- `gone` or `error`.

It exits with code 2 if any URL is an accidental noindex, part of a redirect chain or an error. It was tested on the 34
rows of the old noindex report: 14 indexable, 19 correct redirects, and 1 intentional noindex (/search/).

## 12. Build and tests

`npm run build` passed. It runs:

- validate-data;
- the indexing and camera-check tests;
- the Astro build of 1,316 pages;
- test-dist, which checks 1,316 pages, 117,459 internal links, 1,310 sitemap URLs and 6 noindex pages (the 4
  intentional utility pages plus the 2 withdrawn cameras);
- test-routes, including new blocks 4h4 (sources, tips, WebP order) and 4h5 (withdrawn cameras noindex and out of
  the sitemap);
- check-sitemaps;
- test-seo-editorial, whose viewing-guidance check now accepts the camera's own tips.

`npm run test:maintenance` passed as well.

## Rollback

Nothing is deployed. After a merge, run `git revert <merge>` on main (Cloudflare redeploys), or roll back to the
previous deployment in Cloudflare → Workers → globelivecams → Deployments.

Data-only rollback of the content batch: revert `src/data/cameras.json` to the previous commit.
