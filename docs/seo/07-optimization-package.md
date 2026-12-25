# GlobeLiveCams: technical SEO, AEO and GEO optimization package

> **Superseded on 14 December 2026:** the main address is now `https://globelivecams.com` (no www). Ignore any advice below to redirect to www; it would cause a redirect loop. See [05-google-bing-setup.md](05-google-bing-setup.md).

Prepared 9 December 2026 against the current build and the live site at https://www.globelivecams.com/.
Every count, camera, owner and URL below comes from `src/data/*.json`, the built pages in `dist/`, or a live
request to the site on this date. Nothing here guarantees a ranking position: search and AI engines decide
that, and a directory of 38 embedded streams competes against sites with many years of links and content.
What this package can do is remove every technical reason not to rank, and give each page something unique
to be quoted for.

## 0. Where the site stands today (measured)

| Area | Status on 9 Dec 2026 | Action |
|---|---|---|
| `http://` → `https://` | 308 on every host | None |
| `globelivecams.com` → `www` | 308, path kept (`/japan-live-cams/tokyo/` tested) | None |
| `http://globelivecams.com/` | Two hops: → `https://globelivecams.com/` → `https://www…` | Acceptable, see 4.1 |
| Trailing slash | `/japan-live-cams/tokyo` → 308 → `/japan-live-cams/tokyo/` | None |
| Canonicals | Absolute `https://www.` on every page; `/cameras/?category=…` canonicalises to `/cameras/` | None |
| `/search/` | `Disallow` in robots.txt **and** `noindex, follow` | None |
| Sitemap | 81 URLs, real `lastmod`, only indexable pages | None |
| Schema | Organization, WebSite+SearchAction, FAQPage (home); CollectionPage+ItemList+BreadcrumbList (hubs); VideoObject+BroadcastEvent+BreadcrumbList+FAQPage (cameras) | Two fixes, see 3 |
| Titles | 5 of the 6 requested pages are 62–70 characters because of the ` \| GlobeLiveCams` suffix | Shorter titles in 1.1 |
| Unique text per camera page | ~90 words unique to the camera; the rest (city, country intros) is shared with sibling pages | Viewing guide in 2.3 |

**Gaps that need a code change (not made yet, waiting for your approval):**

1. Shorten the six titles and descriptions in section 1.1.
2. The `/faq/` meta description still mentions "verification labels", which the site no longer shows.
3. Remove the repeated `keywords` string from camera `VideoObject` schema (it reads as keyword stuffing and no engine uses it).
4. Add a per-camera "Viewing guide" block generated from real data (section 2.3).
5. Add the comparison table (section 2.2) to the homepage and category hubs, generated from the camera data so it never goes out of date.
6. Add the six Q&As (section 2.4) to `/faq/`, keeping FAQPage schema identical to the visible text.

---

## 1. Metadata and hub strategy

### 1.1 Titles, descriptions and H1s

Titles are 60 characters or less, including the brand. Descriptions are 150–155 characters. Google rewrites
titles and descriptions when it thinks a query is better served, so treat these as the strongest default,
not a guarantee of what appears.

| URL | Title (chars) | Meta description (chars) | H1 |
|---|---|---|---|
| `/` | Free Live Cams Around the World \| GlobeLiveCams (47) | Watch free live cams from 23 countries: busy city streets, famous landmarks, wildlife waterholes and sunny beaches. Each stream is credited to its owner. (153) | Watch Live Cams Around the World *(keep)* |
| `/live-cams/` | Live Cams by Type: City, Wildlife, Beach \| GlobeLiveCams (56) | Browse free live webcams by type of view: city streets and skylines, landmarks, wildlife, beaches, mountains, harbors and traffic cams in 23 countries. (151) | Live Cams by Type of View |
| `/live-cams/city-views/` | City Live Cams: Streets & Skylines Live \| GlobeLiveCams (55) | Watch 17 free city live cams, from Shibuya Crossing in Tokyo to Temple Bar in Dublin and Dam Square in Amsterdam, each with its location and local time. (152) | City Live Cams *(keep)* |
| `/live-cams/wildlife/` | Wildlife Live Cams: Waterholes & Birds \| GlobeLiveCams (54) | Watch free wildlife live cams from Africa: a Sabi Sand waterhole, a Namib Desert waterhole and a Pretoria garden bird feeder, each with its own local time. (155) | Wildlife Live Cams *(keep)* |
| `/japan-live-cams/tokyo/` | Tokyo Live Cams: Shibuya, Tokyo Tower & Bay \| GlobeLiveCams (59) | Watch 3 free Tokyo live cams: Shibuya Scramble Crossing, Tokyo Tower and Tokyo Bay with the Rainbow Bridge. Check the local time in Tokyo, then press play. (155) | Tokyo Live Cams *(keep)* |
| `/camera/venice-rialto-bridge-palazzo-bembo/` | Rialto Bridge Live Cam, Grand Canal Venice \| GlobeLiveCams (58) | Watch the Rialto Bridge live cam in Venice: a 4K view of gondolas and vaporetti on the Grand Canal from Palazzo Bembo, with local time in Venice, Italy. (152) | Rialto Bridge and Grand Canal, Venice Live Cam *(keep)* |

**Rules so this scales to every page, not just these six:**

- The counts (23 countries, 17 city cams, 3 Tokyo cams) must come from the data at build time, as the site already
  does, so they update when a camera is added. Never hard-code a count.
- The city-hub and category descriptions name real cameras from the list, which is what gives each one a
  different description. That is already how the templates work.
- Camera titles lead with the landmark ("Rialto Bridge Live Cam"), because people search for the place, not
  the stream owner's name.
- One H1 per page, matching the title's topic. The current H1s already meet this; only `/live-cams/` would change.

### 1.2 Long-tail targets per page type

| Page type | Primary pattern | Examples that already have a page |
|---|---|---|
| Camera | `{landmark} live cam`, `{landmark} webcam`, `{landmark} live stream` | Rialto Bridge live cam, Shibuya Crossing live cam, Abbey Road crossing webcam |
| City hub | `{city} live cams`, `{city} webcam`, `live camera {city}` | Tokyo live cams, New York live cams, Venice webcam |
| Country hub | `{country} live cams`, `{country} webcams` | Japan live cams, Italy webcams |
| Category | `{type} live cams`, `live {type} webcams` | wildlife live cams, city live cams, beach webcams |
| Home / directory | `live cams around the world`, `free live webcams` | – |

Head terms like "live cam" are dominated by large networks. The long-tail landmark and city terms are where a
page with a working embed, the local time and a clear answer can compete. `docs/seo/keyword-research.csv`
holds the target list; volumes are blank on purpose until you export real numbers from Search Console or a
keyword tool.

### 1.3 Link-equity flow

The chain you asked for is **already built and live**. Verified in `dist/` on 9 Dec 2026:

```
/camera/venice-rialto-bridge-palazzo-bembo/
   ├─ breadcrumb ─────────► /italy-live-cams/venice/       ("All Venice live cams →" also links here)
   ├─ breadcrumb ─────────► /italy-live-cams/
   ├─ "More tourist attraction live cams →" ► /live-cams/tourist-attractions/
   └─ footer ─────────────► /live-cams/ and /

/italy-live-cams/venice/   → every Venice camera, /italy-live-cams/, nearest cities with cams (by km)
/italy-live-cams/          → every Italian city hub and camera, the category pages its cameras belong to
/live-cams/{type}/         → every camera of that type, /live-cams/
/live-cams/                → every category page, /
/                          → featured cameras, country and city hubs, every category, /world-map/
```

**Rules to keep it clean:**

1. Every internal link to a hub uses the canonical URL with the trailing slash (`/italy-live-cams/venice/`),
   never a redirecting form.
2. Link categories as `/live-cams/{slug}/`, never `/cameras/?category={slug}`. The build currently has zero
   internal links to filtered `/cameras/` URLs except `/cameras/?sort=newest` (harmless, canonicalises to `/cameras/`).
3. Anchor text names the place ("All Venice live cams"), not "click here".
4. Each camera links up (city, country, category) and sideways (other cameras in the same city or nearest
   city). Do not add sitewide footer links to individual cameras; that dilutes the hubs.
5. Countries and cities with no verified camera stay `noindex, follow` and out of the sitemap, as now. Do not
   link to them from the homepage hero or menus.

---

## 2. AEO and GEO content blueprint

### 2.1 Direct-answer summary (45 words)

For the homepage "What is GlobeLiveCams?" block, `/about/`, and `llms.txt`. Build the numbers from the data
so they stay true:

> GlobeLiveCams is a free directory of 38 public live webcams in 23 countries, organised by country, city and
> type of view. Every stream plays in YouTube's own player, is credited to its owner, and shows the camera's
> location and local time. No account is needed.

Why this shape works for AI answers: it names the entity, defines what it is, gives concrete scope (38, 23),
states how it works and what it is not (no account, owner-credited), all in sentences that make sense when
quoted alone.

### 2.2 Comparison table (quotable)

Generate this from `cameras.json`, showing only cameras that are verified and live at the last check. "Best
time to watch" is editorial guidance based on what the camera shows; it is not measured viewing data. Local
offsets are for December (northern-hemisphere winter time).

| Camera / Location | Category | Stream type | Best time to watch (local time) |
|---|---|---|---|
| Shibuya Scramble Crossing, Tokyo, Japan | City views | YouTube live by ANN News (TV Asahi) | Evening, 18:00–21:00 JST (UTC+9), when crowds are heaviest and the giant screens are lit |
| Tokyo Tower, Tokyo, Japan | Tourist attraction | YouTube live, official Tokyo Tower channel | After sunset (JST, UTC+9), when the tower is illuminated |
| Times Square North 4K, New York, USA | Tourist attraction | YouTube live 4K by EarthCam | After dark, EST (UTC−5), when the billboards light up; 31 December for the Ball Drop |
| Rialto Bridge and Grand Canal, Venice, Italy | Tourist attraction | YouTube live 4K by I Love You Venice | Daylight, 08:00–17:00 CET (UTC+1), for gondola and vaporetto traffic |
| Abbey Road Crossing, London, UK | Tourist attraction | YouTube live 4K by EarthCam | Daytime GMT (UTC+0), when visitors recreate the album-cover photo |
| Niagara Falls (Horseshoe Falls), Canada | Tourist attraction | YouTube live by EarthCam | Daytime EST for the mist; after dark for the nightly coloured illumination |
| Han River and Banpo Bridge, Seoul, South Korea | City views | YouTube live 4K by Daily Seoul Hangang Live Cam | Evening KST (UTC+9); the Moonlight Rainbow Fountain runs in the warmer months |
| Copacabana Beach, Posto 6, Rio de Janeiro, Brazil | Beaches | YouTube live by Homes in Rio | Morning and late afternoon BRT (UTC−3) |
| Mount Batur from Kintamani, Bali, Indonesia | Mountains | YouTube live by Arkaluna Resort & Adventure | Sunrise, about 06:00 WITA (UTC+8) |
| Nkorho Bush Lodge waterhole, Sabi Sand, South Africa | Wildlife | YouTube live by Africam | Early morning and late afternoon SAST (UTC+2), when animals typically come to drink |

**Rules:** one row per camera, no row for an offline or unverified camera, owner named in every row, and the
table rendered as a real HTML `<table>` with a `<caption>` (AI engines and Google parse tables far more
reliably than styled `<div>` grids).

### 2.3 Camera-page viewing guide (150–200 words of camera-specific text)

Today a camera page has about 536 words, but only about 90 are unique to that camera; the city and country
intros repeat across sibling pages. Add a "Viewing guide" section, built from fields that exist or can be
added to each camera record. **Every field must be a checked fact about that specific camera; if a field is
unknown, leave the sentence out instead of filling it with generic text.** Templated filler across 38 pages
is exactly what Google's scaled-content policy targets.

**Template** (fields in `{braces}`, optional sentences in `[brackets]`):

> **What you see.** The {name} camera {is mounted at / looks out from} {cameraPosition}, facing {direction /
> subject}. In the frame: {whatYouCanSee joined as a sentence}. [The stream is in 4K.] [Audio: {ambient
> sound / music / none}.]
>
> **Local time.** {city} runs on {time-zone name} ({UTC offset}[, {summer offset} from {DST start} to {DST
> end}]). It is now {live clock} there. [The view is dark between roughly {night window} local time{, but
> {lit feature} is illuminated after sunset}.]
>
> **When to watch.** {bestTime sentence, specific to what the camera shows}.
>
> **Nearby.** [Within {distance} of the camera: {2–3 landmarks, each verified on a map}.] Other live cams
> nearby: {nearest GlobeLiveCams cameras by km, generated}.
>
> **Stream availability.** This is a public YouTube live stream run by {sourceName}. At our last check on
> {lastChecked} it was {live / offline}. If the owner pauses or ends the stream, the player shows YouTube's
> offline message; we re-check every listed stream regularly.

**Filled example: `/camera/venice-rialto-bridge-palazzo-bembo/`** (≈185 words; check the landmark facts on a
map before publishing):

> **What you see.** This camera looks out from Palazzo Bembo on the Riva del Carbon, on the San Marco side of
> the Grand Canal, straight at the Rialto Bridge. In the frame are the stone bridge itself, the Grand Canal,
> gondolas, vaporetto water buses and delivery boats, and the historic palaces lining both banks. The stream
> is in 4K.
>
> **Local time.** Venice runs on Central European Time (UTC+1), and on UTC+2 from the last Sunday of March
> to the last Sunday of October. The live clock above shows the current time there.
>
> **When to watch.** Boat traffic is busiest in daylight, roughly 08:00 to 17:00 local time; after dark the
> bridge is lit but the canal is quiet.
>
> **Nearby.** Just beyond the bridge on the San Polo side is the Rialto Market; beside the bridge on this
> side is the Fondaco dei Tedeschi. The Rialto vaporetto stop is a few steps from the camera.
>
> **Stream availability.** This is a public YouTube live stream run by I Love You Venice. At our last check
> on 9 December 2026 it was live.

**Data to add per camera** (new optional fields in `cameras.json`, validated by `npm run validate:data`):
`cameraPosition`, `facing`, `audio`, `bestTime`, `nearbyLandmarks[]`. The local-time sentence, nearby
GlobeLiveCams cameras and availability sentence are generated, so they cost nothing to maintain.

### 2.4 Six snippet-ready Q&As

Each answer starts with the direct answer in the first sentence, and stays under 60 words so it can be
quoted whole. Use them on `/faq/` (and the relevant ones on category hubs) with FAQPage schema whose text
**exactly** matches what is visible.

1. **Are the live cams on GlobeLiveCams free to watch?**
   Yes. Every camera is a public YouTube live stream, and you can watch it free with no account or sign-up.
   GlobeLiveCams does not host or record the video; it embeds the owner's stream in YouTube's standard player
   and credits the owner on every camera page.

2. **Are the cameras really live?**
   Each stream is checked against YouTube and labelled Live or Offline from the last check. A Live label means
   the stream was broadcasting when we checked; the owner can pause it at any time, so the player itself is
   the final word.

3. **What time is it where the camera is?**
   Every camera page shows a live clock in the camera's own time zone, so you can tell whether it is day or
   night there before you press play. The time zone name is shown next to the clock.

4. **What are the best live cams to watch at night?**
   Cameras with lit landmarks are best after dark: Times Square in New York, Tokyo Tower, and Niagara Falls,
   which is illuminated every night. Check each page's local-time clock to catch them after sunset.
   *(Generate the list from cameras whose `bestTime` mentions night, so it stays accurate.)*

5. **Can I watch wildlife live cams from Africa?**
   Yes. GlobeLiveCams lists a waterhole camera at Nkorho Bush Lodge in the Sabi Sand Game Reserve, South
   Africa, a Namib Desert waterhole in Namibia, and a garden bird feeder in Pretoria. Early morning and late
   afternoon local time are usually the busiest times at waterholes.

6. **Why is a camera showing offline or a black screen?**
   The owner may have paused or ended the stream, or it may be night at the camera. Check the local-time
   clock on the page. Streams that stay offline are marked Offline at our next check and removed if they do
   not return.

---

## 3. JSON-LD structured data

The site already outputs all three schema sets below. These are the recommended final versions, with the two
fixes applied. Values in `{braces}` are filled from data at build time.

### 3(a) Homepage: WebSite + Organization

Note: Google retired the sitelinks search box in November 2024, so `SearchAction` no longer produces a
visible search feature. It is still valid schema, other engines can read it, and it does no harm. It points at
`/search/`, the site's real search, which is correctly `noindex`; search result pages should never be indexed.

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://www.globelivecams.com/#organization",
      "name": "GlobeLiveCams",
      "url": "https://www.globelivecams.com/",
      "logo": {
        "@type": "ImageObject",
        "url": "https://www.globelivecams.com/logo-512.png",
        "width": 512,
        "height": 512
      },
      "email": "contact@globelivecams.com",
      "contactPoint": {
        "@type": "ContactPoint",
        "contactType": "customer support",
        "email": "contact@globelivecams.com",
        "availableLanguage": "English"
      }
    },
    {
      "@type": "WebSite",
      "@id": "https://www.globelivecams.com/#website",
      "name": "GlobeLiveCams",
      "url": "https://www.globelivecams.com/",
      "inLanguage": "en",
      "publisher": { "@id": "https://www.globelivecams.com/#organization" },
      "potentialAction": {
        "@type": "SearchAction",
        "target": {
          "@type": "EntryPoint",
          "urlTemplate": "https://www.globelivecams.com/search/?q={search_term_string}"
        },
        "query-input": "required name=search_term_string"
      }
    }
  ]
}
```

This matches what the site outputs today. Check before publishing: the contact mailbox must exist (see the
open owner actions in `05-google-bing-setup.md`). Do not add `sameAs` until real social profiles exist.

### 3(b) Country, city and category hubs: CollectionPage + ItemList + BreadcrumbList

Example for `/japan-live-cams/tokyo/`. List only cameras that appear on the page, in the same order.

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "CollectionPage",
      "@id": "https://www.globelivecams.com/japan-live-cams/tokyo/#page",
      "name": "Tokyo Live Cams",
      "url": "https://www.globelivecams.com/japan-live-cams/tokyo/",
      "inLanguage": "en",
      "isPartOf": { "@id": "https://www.globelivecams.com/#website" },
      "about": {
        "@type": "City",
        "name": "Tokyo",
        "containedInPlace": { "@type": "Country", "name": "Japan" },
        "geo": { "@type": "GeoCoordinates", "latitude": 35.6762, "longitude": 139.6503 }
      },
      "breadcrumb": { "@id": "https://www.globelivecams.com/japan-live-cams/tokyo/#breadcrumb" },
      "mainEntity": {
        "@type": "ItemList",
        "numberOfItems": 3,
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Tokyo Tower Live Camera", "url": "https://www.globelivecams.com/camera/tokyo-tower-official-live-camera/" },
          { "@type": "ListItem", "position": 2, "name": "Shibuya Scramble Crossing", "url": "https://www.globelivecams.com/camera/tokyo-shibuya-scramble-crossing-ann/" },
          { "@type": "ListItem", "position": 3, "name": "Tokyo Bay & Rainbow Bridge", "url": "https://www.globelivecams.com/camera/tokyo-bay-rainbow-bridge-tokyo-views/" }
        ]
      }
    },
    {
      "@type": "BreadcrumbList",
      "@id": "https://www.globelivecams.com/japan-live-cams/tokyo/#breadcrumb",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://www.globelivecams.com/" },
        { "@type": "ListItem", "position": 2, "name": "Japan", "item": "https://www.globelivecams.com/japan-live-cams/" },
        { "@type": "ListItem", "position": 3, "name": "Tokyo", "item": "https://www.globelivecams.com/japan-live-cams/tokyo/" }
      ]
    }
  ]
}
```

- **Country hubs:** `about` is a `Country`; the breadcrumb ends at the country.
- **Category hubs** (`/live-cams/wildlife/`): drop `about.geo`. Set `about` to `{"@type": "Thing", "name": "Wildlife live cams"}`. The breadcrumb is Home › Live cams by type › Wildlife.
- **Pages that are `noindex`:** keep the schema (it is harmless), but they will not be eligible for anything.

### 3(c) Camera pages: VideoObject with BroadcastEvent + BreadcrumbList

Example for `/camera/venice-rialto-bridge-palazzo-bembo/`. **Fix 1:** delete the repeated `keywords` string
the site outputs today. **Fix 2:** credit the stream owner as `creator`, never GlobeLiveCams, because we do
not publish the video.

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "VideoObject",
      "@id": "https://www.globelivecams.com/camera/venice-rialto-bridge-palazzo-bembo/#video",
      "name": "Rialto Bridge and Grand Canal, Venice Live Cam",
      "description": "A 4K live view of the Rialto Bridge and the Grand Canal, streamed from Palazzo Bembo on the canal bank. Gondolas, vaporetto water buses and delivery boats pass beneath the oldest of the four bridges across the Grand Canal throughout the day.",
      "thumbnailUrl": ["https://i.ytimg.com/vi/nviU2HYj-Jc/hqdefault.jpg"],
      "uploadDate": "2026-09-28T02:09:45-07:00",
      "embedUrl": "https://www.youtube.com/embed/nviU2HYj-Jc",
      "contentUrl": "https://www.youtube.com/watch?v=nviU2HYj-Jc",
      "creator": { "@type": "Organization", "name": "I Love You Venice", "url": "https://www.youtube.com/watch?v=nviU2HYj-Jc" },
      "contentLocation": {
        "@type": "Place",
        "name": "Rialto Bridge, Venice, Italy",
        "address": { "@type": "PostalAddress", "addressLocality": "Venice", "addressCountry": "IT" },
        "geo": { "@type": "GeoCoordinates", "latitude": 45.4374, "longitude": 12.3362 }
      },
      "publication": {
        "@type": "BroadcastEvent",
        "isLiveBroadcast": true,
        "startDate": "2026-09-28T09:12:17+00:00"
      }
    },
    {
      "@type": "BreadcrumbList",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://www.globelivecams.com/" },
        { "@type": "ListItem", "position": 2, "name": "Italy", "item": "https://www.globelivecams.com/italy-live-cams/" },
        { "@type": "ListItem", "position": 3, "name": "Venice", "item": "https://www.globelivecams.com/italy-live-cams/venice/" },
        { "@type": "ListItem", "position": 4, "name": "Rialto Bridge and Grand Canal, Venice", "item": "https://www.globelivecams.com/camera/venice-rialto-bridge-palazzo-bembo/" }
      ]
    }
  ]
}
```

**Rules for VideoObject on this site:**

- `uploadDate` and `startDate` come from the YouTube API record (`uploadDate`, `liveStartDate`), never from today's date.
- When a stream ends, add `"endDate"` to the `BroadcastEvent` and set `isLiveBroadcast` to `false`, or remove
  the camera. Never leave `isLiveBroadcast: true` on a stream that has ended.
- Only output `geo` when `locationVerified` is true (the site already does this).
- Validate every template with Google's Rich Results Test and validator.schema.org after each change. Google
  may still choose not to show a video result for an embedded third-party stream; valid markup makes a page
  eligible, it does not guarantee a feature.

---

## 4. Canonical, redirect and indexing checklist

### 4.1 Redirects (Vercel)

| Rule | How it is done on Vercel | Live check on 9 Dec 2026 |
|---|---|---|
| `http://` → `https://` | Automatic on Vercel for every domain; it cannot be turned off | ✔ 308 |
| `globelivecams.com` → `www.globelivecams.com` | Vercel → Project → Settings → Domains: `www.globelivecams.com` is the primary domain; `globelivecams.com` is set to **Redirect to www.globelivecams.com, 308** | ✔ 308, path and query kept |
| Trailing slash | `"trailingSlash": true` in `vercel.json` | ✔ `/japan-live-cams/tokyo` → `/japan-live-cams/tokyo/` |
| `http://globelivecams.com` | Vercel upgrades to HTTPS on the same host first, then applies the www redirect: two 308 hops | Acceptable. Google follows up to 10 hops and passes signals through 308s. Only one external entry point does this, and all internal links and the sitemap use the final URL. |

**To verify yourself:**

```bash
curl -sIL http://globelivecams.com/japan-live-cams/tokyo | grep -iE "^(HTTP|location)"
curl -sIL https://www.globelivecams.com/japan-live-cams/tokyo | grep -iE "^(HTTP|location)"
```

The chain must end in `200` at `https://www.globelivecams.com/japan-live-cams/tokyo/` with only 308s before it.

### 4.2 Canonical tags

- Every indexable page has a self-referencing, absolute `https://www.` canonical with a trailing slash. Already true; `npm run test:dist` fails the build if a canonical is missing or uses the bare domain.
- Filter, sort and tracking variants (`/cameras/?category=beaches`, `?sort=newest`, `?utm_source=…`) keep the canonical of the clean URL. Already true.
- Never canonicalise a camera page to its city hub, or a city hub to its country hub; they are different pages for different queries.
- Never point a canonical at a `noindex` or redirecting URL.

### 4.3 `/cameras/` vs `/live-cams/`: avoiding duplicates

These are different pages, not duplicates, and should both stay indexed:

| Page | Purpose | Content |
|---|---|---|
| `/cameras/` | The interactive directory: search, filters, sort | Every camera in one grid |
| `/live-cams/` | Hub of view types | One card per category, linking to `/live-cams/{type}/` |
| `/live-cams/{type}/` | Landing page for "{type} live cams" | Intro, answer paragraph, that category's cameras, FAQ |

**Rules:**

1. Filtered `/cameras/` URLs are never linked internally as a substitute for category pages, never listed in the sitemap, and always canonicalise to `/cameras/`.
2. Do not create a `/cameras/{type}/` or `/live-cams/{country}/` path; country hubs live only at `/{country}-live-cams/`.
3. Give the two pages distinct titles and H1s ("Explore live cameras" vs "Live cams by type of view"), as now.
4. A category page is built once it has 1 camera, and only becomes `index` when it has at least 3 verified cameras (`CATEGORY_MIN_VERIFIED`). Thinner categories stay `noindex, follow` so they do not compete as thin duplicates of `/cameras/`.

### 4.4 Indexing checks in Google Search Console (and Bing)

**After each deploy:**

1. **URL Inspection** on `/`, one country hub, one city hub, one category and one camera. Check "URL is on Google" or "can be indexed", and that the **user-declared** canonical equals the **Google-selected** canonical.
2. Click **Test live URL** → **View tested page** → **Screenshot**. The embed placeholder, H1 and text must be visible, not blank.
3. **Sitemaps:** submit `https://www.globelivecams.com/sitemap.xml` once. Check "Success" and that "Discovered URLs" is 81 (or the current count).

**Weekly (Pages / Page indexing report):**

| Status | Expected for this site | Action if wrong |
|---|---|---|
| Indexed | Indexable hubs and verified cameras | – |
| Excluded by 'noindex' tag | `/search/`, countries and cities without a verified camera, thin categories | Expected. Act only if an important page appears here |
| Alternate page with proper canonical tag | `/cameras/?…` variants | Expected |
| Page with redirect | `http://`, bare-domain and no-slash URLs | Expected |
| Duplicate, Google chose different canonical than user | Should be empty | Make the two pages' text clearly different, or consolidate them |
| Crawled – currently not indexed | Common for new camera pages | Add the viewing guide (2.3) and more internal links from hubs; then Request indexing |
| Discovered – currently not indexed | New site, low crawl priority | Normal early on; links from other sites help most |

**Also check:**

- **Video indexing report:** expect "No video detected" or "Video outside the viewport" for some pages, because the player loads on click. Treat it as information, not an error: the page can still rank as a web result.
- **Enhancements:** the Breadcrumbs and FAQ reports should show 0 invalid items. (Google only shows FAQ rich results for government and health sites, but the markup still helps other engines.)
- **Bing Webmaster Tools:** import from Search Console, submit the sitemap, and run `npm run indexnow` after each deploy to push changed URLs to Bing and other IndexNow engines.
- **AI crawlers:** robots.txt allows all agents on `/`, so Googlebot, Bingbot, OAI-SearchBot, PerplexityBot and ClaudeBot can read the pages. `/llms.txt` lists the hubs and cameras with their last-check status.
