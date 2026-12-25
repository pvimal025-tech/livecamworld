# High-engagement camera candidates, 25 December 2026

Scope: 25 YouTube live streams proposed by the owner after research on 25 December 2026. Each one was checked against the full `src/data/cameras.json` inventory (764 cameras before this change) and against the owner's published terms. **21 were added and 4 rejected.** Nothing was merged or deployed.

Branch: `feature/high-engagement-cameras`.

## How each candidate was checked (2026-12-25, about 10:37 UTC)

1. **Stream state.** The public watch page and oEmbed were read with the project's own classifier (`scripts/lib/youtube-check.mjs`). For each stream it recorded whether it is live now (`isLiveNow`), whether it is live content, premiere or upcoming status, playability, members-only status, region availability, channel, owner title and description, upload time and live-start time. `npm run verify:youtube -- --only <21 new ids>` was then run on the added cameras: 21 checked, 21 live, 0 needing attention.
2. **Live playback, not a recording or loop.** YouTube reported every candidate as a broadcast that is live now, with no end time. No candidate was a premiere, an upcoming stream, members-only, private, deleted or region-restricted (all were playable in 249 regions). The current preview frame was also compared with local time. Karuizawa, Awaji, Duluth, Little Miami and Emerald Shores burn a clock into the picture, and each clock matched the check time. Lourdes, HMS Warrior, Adelaide, Patong and the otter cam showed daylight or darkness that matched local time. The other previews were custom graphics or older images, so for those cameras the evidence is YouTube's live status plus the operator's own description. A direct frame grab from the stream was not possible, because YouTube no longer exposes the stream manifest to public requests.
3. **Embedding.** oEmbed answered 200 and `playableInEmbed` was true for all 25.
4. **Owner permission.** Each owner description was read in full for reuse, embedding, re-streaming and commercial-use terms. Where a description pointed to a policy page (Virtual Railfan), that page was read too. No stream with a restriction was added, and no restriction was worked around.
5. **Duplicates.** Each candidate was checked against all 764 cameras by video ID, channel ID, place name, landmark, alternative names and operator. No candidate matched an existing camera. Close neighbours are noted in the table.
6. **Location.** Coordinates come from OpenStreetMap Nominatim (one request per 1.2 seconds, generic user agent). For named camera sites (a building, ship, monument, hotel or museum), the site's coordinates are used. Where the owner names only a town, the town's coordinates are used and the camera's `notes` say they are approximate. No coordinate was estimated by hand.
7. **Wildlife nests.** For the two bald eagle nests, no coordinates are stored or shown and no property details are repeated. They are listed as editorial-review cameras, so they have no map pin, no geo meta and no VideoObject.

Viewer counts seen during research were **not** recorded, because they are one-off snapshots and not a measure of popularity.

## Results

| # | Camera | Duplicate status | Live playback | Embedding | Source permission | Final URL | Decision |
|---|---|---|---|---|---|---|---|
| 1 | Sanctuary of Our Lady of Lourdes (`ESNa1vdHcYY`) | Not a duplicate (no Lourdes camera listed) | Live; daytime frame of the grotto matched local time | Allowed | Official sanctuary channel; no restriction | https://globelivecams.com/camera/sanctuary-of-our-lady-of-lourdes/ | **Accepted**, verified |
| 2 | ISS Earth View 4K by Sen (`fO9e9jnhYK8`) | Not a duplicate (no space camera listed) | Live | Allowed by YouTube | **Refused by owner:** "You may not use our content for any commercial purpose … Re-streaming or re-use of our content is prohibited." | n/a | **Rejected**: permission needed |
| 3 | Karuizawa Birds and Squirrels (`HXp5x6llMo4`) | Not a duplicate | Live; on-screen clock 2026-12-25 19:35 JST | Allowed | Private owner's channel; no restriction | https://globelivecams.com/camera/karuizawa-birds-and-squirrels/ | **Accepted**, verified (town-level, approximate) |
| 4 | Awaji Island Monkey Center (`lsxYH2XQQCg`) | Not a duplicate | Live; on-screen clock 2026-12-25 19:33 | Allowed | Operated by the centre itself (channel About text); no restriction | https://globelivecams.com/camera/awaji-island-monkey-center/ | **Accepted**, verified |
| 5 | Avenida Paulista, São Paulo (`eTz4XgOQaAE`) | Not a duplicate | Live, but content not confirmed: the preview is the Jovem Pan News logo, and the description and keywords are those of a 24-hour news channel | Allowed | No restriction found, but it is a news broadcaster's channel | n/a | **Rejected**: not confirmed as a camera view; needs a manual look at the stream |
| 6 | Spokane Railway East View (`2blgPhEGUy0`) | Not a duplicate | Live | Allowed by YouTube | **Refused by owner:** "Duplication or distribution of our videos is STRICTLY prohibited without permission." virtualrailfan.com/recording forbids re-streaming without prior consent and says it acts against monetised users | n/a | **Rejected**: permission needed (support@virtualrailfan.com) |
| 7 | Duluth Aerial Lift Bridge (`36MiI7NltHk`) | Not a duplicate | Live; on-screen clock 2026-12-25 04:38 | Allowed | No restriction | https://globelivecams.com/camera/duluth-aerial-lift-bridge/ | **Accepted**, verified |
| 8 | Mackinac Bridge (`Mf_qId_7mlM`) | Not a duplicate | Live (preview is a custom graphic) | Allowed | Motel's own channel; no restriction | https://globelivecams.com/camera/mackinac-bridge/ | **Accepted**, verified |
| 9 | HMS Warrior, Portsmouth Harbour (`RVssQaFXeNI`) | Not a duplicate | Live; daylight frame matched local time | Allowed | Official Royal Navy Museums channel; no restriction | https://globelivecams.com/camera/hms-warrior-portsmouth-harbour/ | **Accepted**, verified |
| 10 | Southernmost Beach Resort Buoy (`vvdy20Ho7ac`) | Not a duplicate; the 2 Key West cameras show Stock Island and the Bight Marina | Live (preview older than the check) | Allowed | No restriction | https://globelivecams.com/camera/southernmost-beach-resort-buoy/ | **Accepted**, verified |
| 11 | Big Bear Lake (`pofGnqJbCBY`) | Not a duplicate | Live (preview is a custom graphic) | Allowed | Local channel; no restriction | https://globelivecams.com/camera/big-bear-lake/ | **Accepted**, editorial review only (camera position not published) |
| 12 | Seokchon Lake, Seoul (`AKcsJqkcRP0`) | Not a duplicate | Live | Allowed ("퍼가기 가능") | **Refused by owner:** "상업적 사용 불가능" (commercial use not allowed). The site carries ads | n/a | **Rejected**: permission needed (gigaeyes.livetv@kt.com) |
| 13 | Adelaide Airport Runway 23 (`H3W5vZbp0Yc`) | Not a duplicate | Live; night frame matched local time | Allowed | Official airport channel; no restriction | https://globelivecams.com/camera/adelaide-airport-runway-23/ | **Accepted**, verified |
| 14 | Nanai Road, Patong (`uEkJjuAjWa0`) | Not a duplicate; same channel as the listed Bangkok Chao Phraya camera | Live; frame overlay names Nanai Road | Allowed | No restriction | https://globelivecams.com/camera/nanai-road-patong/ | **Accepted**, verified |
| 15 | Teign Estuary, Teignmouth (`p3PWe3tIDDM`) | Not a duplicate; the listed Back Beach, Teignmouth is a fixed Coast Cams view, while this is a panning estuary camera from Railcam UK. Both can show the harbour | Live (preview older than the check) | Allowed | Railcam UK, already used for Barking; no restriction | https://globelivecams.com/camera/teign-estuary-teignmouth/ | **Accepted**, verified (town-level, approximate) |
| 16 | Canopy Tower Tropical Hummingbirds (`JE2CGFclrRg`) | Not a duplicate | Live (preview older than the check) | Allowed | explore.org, already used; no restriction | https://globelivecams.com/camera/canopy-tower-tropical-hummingbirds/ | **Accepted**, verified |
| 17 | Guanyinshan Mountain (`gNWeZsaqD98`) | Not a duplicate | Live (preview is a titled graphic) | Allowed | Government owner asks for source credit and welcomes sharing; credited | https://globelivecams.com/camera/guanyinshan-mountain/ | **Accepted**, verified |
| 18 | Great Lakes Bald Eagle Nest (`kVIfqMTzkfI`) | Not a duplicate (only the Decorah and Philippine eagle nests are listed) | Live (preview is a custom graphic) | Allowed | No restriction | https://globelivecams.com/camera/great-lakes-bald-eagle-nest/ | **Accepted**, editorial review only, nest location withheld |
| 19 | Little Miami Bald Eagle Nest 3 (`YD6lH44uLBM`) | Not a duplicate | Live; on-screen clock 2026-12-25 05:32 | Allowed | Conservancy channel; no restriction | https://globelivecams.com/camera/little-miami-bald-eagle-nest-3/ | **Accepted**, editorial review only, nest location withheld |
| 20 | Northumberland Aurora (`MYeOK93smBw`) | Not a duplicate | Live (preview older than the check) | Allowed | No restriction | https://globelivecams.com/camera/northumberland-aurora/ | **Accepted**, verified (village-level, approximate) |
| 21 | Calvert Marine Museum River Otters (`zIvtJ05k-bI`) | Not a duplicate; the listed Monterey sea otters are a different species and place | Live; night infrared frame matched local time | Allowed | Official museum channel; no restriction | https://globelivecams.com/camera/calvert-marine-museum-river-otters/ | **Accepted**, verified |
| 22 | Heping Island Park (`2SiZ6VUKbZI`) | Not a duplicate | Live (preview is a titled graphic) | Allowed | Same government owner as #17; credited | https://globelivecams.com/camera/heping-island-park/ | **Accepted**, verified |
| 23 | Sheraton Maui, Kaanapali Beach (`HuYWHvFWais`) | Not a duplicate | Live (preview older than the check) | Allowed | Ozolio's official channel; no restriction | https://globelivecams.com/camera/sheraton-maui-kaanapali-beach/ | **Accepted**, verified |
| 24 | Emerald Shores, Miramar Beach (`wLCCVy2JY18`) | Not a duplicate | Live; on-screen clock 2026-12-25 03:37 | Allowed | Beach-service owner; no restriction | https://globelivecams.com/camera/emerald-shores-miramar-beach/ | **Accepted**, verified |
| 25 | Springfield CID Railway PTZ (`_ml6k80wSVc`) | Not a duplicate | Live (preview older than the check) | Allowed | No restriction | https://globelivecams.com/camera/springfield-cid-railway-ptz/ | **Accepted**, verified (city-centre coordinates, approximate) |

The ISS stream was not added, so no "space" location model was needed. If Sen grants permission later, it should be added without a fixed geographic location, which would need a small data-model change, because every camera currently needs a country.

## Second list (checked 2026-12-25, about 11:10 UTC)

The owner sent a second list of 10. Five were already handled above: Lourdes, Karuizawa and Awaji (added), and the ISS and Avenida Paulista (rejected). The other five were checked the same way. Cameras use the owner's exact names.

| Camera | Duplicate status | Live playback | Embedding | Source permission | Final URL | Decision |
|---|---|---|---|---|---|---|
| Dolomites Panorama (`Y1qp-EVF_oU`) | Not a duplicate | Live, but a rotating programme: "From the Dolomites through South Tyrol to Lombardy: 24/7 panorama views", switching between many feratel webcams with a music soundtrack | Allowed | feratel; no restriction in the description | n/a | **Rejected**: a compilation of many cameras with no single location, like the compilations excluded in the Italy research |
| Leavenworth Village (`TmtVbezZaqg`) | Not a duplicate | Live; night frame of the Christmas lights matched local time. The owner delays the stream on December weekends ("not broadcasting in real time"), and the page says so | Allowed | Official Visit Leavenworth channel; no restriction | https://globelivecams.com/camera/leavenworth-village/ | **Accepted**, verified |
| Soggy Dollar Beach (`V_I168MM-ik`) | Not a duplicate (the only other BVI camera is Scrub Island) | Live (preview is a promotional photo) | Allowed | The bar's own channel; no restriction | https://globelivecams.com/camera/soggy-dollar-beach/ | **Accepted**, verified |
| Fukuoka Airport (`cTD7nITGhE0`) | Not a duplicate (the listed Fukuoka cameras show Hakata Station and Hakata Port) | Live (preview is a custom graphic) | Allowed | Independent plane-spotting channel; no restriction | https://globelivecams.com/camera/fukuoka-airport/ | **Accepted**, editorial review only (camera position not published) |
| North Carolina Wildlife (`oI8R4_UG3Fs`) | Not a duplicate | Live (preview is a custom graphic) | Allowed | Private owner; no restriction | https://globelivecams.com/camera/north-carolina-wildlife/ | **Accepted**, editorial review only; private property, so no coordinates |

New city hubs: Leavenworth (Washington) and Jost Van Dyke (British Virgin Islands).

## Site changes

- `src/data/cameras.json`: 25 cameras across both lists (20 verified, 5 editorial review), using the owner's exact names. Every record has the owner's title (`streamTitle`), `channelId`, upload and live-start times, the check date and a `notes` field with the evidence.
- `src/data/cities.json`: 17 new city hubs: Lourdes, Karuizawa, Sumoto, Duluth, Mackinaw City, Portsmouth, Big Bear Lake, Adelaide, Patong, Bali District, Keelung, Traverse City, Cresswell, Solomons, Kaanapali, Miramar Beach and Springfield (Missouri). Key West and Teignmouth already existed.
- `src/data/countries.json`: Panama (`/panama-live-cams/`) for the Canopy Tower camera.
- `src/lib/data.ts`: Panama's single time zone, so the camera page shows local time without a city.
- No existing camera, URL, canonical, redirect, hreflang, robots, ads.txt, AdSense or Analytics setting was changed. The click-to-load YouTube player is unchanged.
- The new cameras automatically appear in `sitemap-cameras.xml` and `sitemap-places.xml`, and the 18 verified ones in `sitemap-videos.xml` with VideoObject markup. The 3 editorial-review cameras are indexable but have no VideoObject. Related and nearby camera links are generated by the existing templates.

## Tests

On 25 December 2026, `npx tsc --noEmit` passed, and `npm run build` passed: data validation, indexing, camera-check tests, Astro build (1306 pages), dist checks, route tests, sitemap validation (11 sitemaps, 1304 URLs) and editorial SEO checks (785 unique titles and descriptions).

## Owner decisions

- **Rejected for permission:** Sen (ISS), Virtual Railfan (Spokane) and GiGAeyes (Seokchon Lake). Each owner forbids commercial use or re-streaming without consent. No outreach was sent.
- **Avenida Paulista:** open the stream and confirm that it is a fixed camera on the avenue, not news programming, before reconsidering it.
- **Approximate coordinates:** Karuizawa, Teignmouth, Cresswell, Springfield, Adelaide Airport, Nanai Road and Emerald Shores use town or area coordinates, as recorded in each camera's notes.
