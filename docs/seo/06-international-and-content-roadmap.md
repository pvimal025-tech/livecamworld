# 6. International, content and authority roadmap

> Camera counts, article readiness and outreach here date from 9 December 2026. [The master report](09-master-report.md) has the current ones. The multilingual plan below still applies.

## Multilingual pages: decision

**Not launched in this round.** The brief allows translated versions only "when complete, useful translations are available", and none exist yet. A useful translated page needs, per language:

- the interface (navigation, labels, buttons, filters, footer, 404, search),
- every camera description and "what you can see" list (38 cameras),
- every city and country description (31 cities, 26 countries) and the category introductions,
- the FAQ, About, Privacy, Terms and Copyright pages, reviewed by a fluent speaker,
- a way to keep all of that in step as cameras are added and re-checked.

Publishing English camera content under `/es/` with translated menus would create thin duplicates, which is exactly what the brief forbids.

### Recommended pilot (when approved)

1. **One language first: Spanish** (largest combined audience of the candidates; the Spanish SERP sample showed localised directories winning). Portuguese is a close second because of Brazil.
2. Add `astro.config.mjs` i18n routing with English at the root (no `/en/` prefix, so no existing URL changes) and Spanish under `/es/`.
3. Move interface text into `src/i18n/en.json` and `src/i18n/es.json`; add translated fields to the data (`description_es`, `whatYouCanSee_es`, …).
4. Build a Spanish page **only** when its camera, city and country texts all exist in Spanish; otherwise no `/es/` page and no hreflang for it.
5. Emit reciprocal `hreflang="en"`, `hreflang="es"` and `x-default` (English) on each pair, with self-referencing canonicals, a language switcher and Spanish sitemap entries. Extend `test:dist` to check reciprocity.
6. Measure for 2 to 3 months in Search Console (filter by country and query language) before adding French, German, Italian, Portuguese or Japanese.

## Editorial plan (original articles linking verified cameras)

Each article should be written or reviewed by a person, cite the camera owners, explain why each view is worth watching (best time of day, what to look for, local time difference) and link only to verified cameras. Publish an article only when it has enough verified cameras to be useful.

| Article | Verified cameras available now | Ready? |
|---|---|---|
| Famous landmarks you can watch live | Times Square (2), Herald Square, Abbey Road, Niagara Falls, Tokyo Tower, Shibuya Crossing, Dam Square, Rialto Bridge, CN Tower, Cruiser Aurora, Zócalo | Yes |
| Famous city webcams around the world | 13 city-view cameras in 12 cities | Yes |
| Wildlife and animal webcams: when to watch | Sabi Sand waterhole, Namib Desert waterhole, Pretoria bird feeder | Borderline (3); add 2 to 3 more first |
| Beach webcams around the world | Copacabana (verified) + 2 unverified Venice Beach cams | No: verify first |
| Mountain and volcano webcams | Mount Batur | No |
| Airport and plane spotting webcams | none | No |
| Traffic and road cameras | none verified | No |

Suggested cadence: one well-researched article a month, not batches of generated pages.

## Coverage plan (the biggest lever)

1. Verify the 11 pending cameras (Paris, Sydney ×2, Los Angeles ×3, Melbourne, Madrid, Warsaw, Bangkok, Sittard). This alone opens 5 countries (Australia, France, Poland, Spain, Thailand), 8 cities and up to 2 category pages to search engines.
2. Then add verified cameras where searches are large and coverage is thin: London (more views), Paris, Rome, Barcelona, Dubai, Hong Kong, Prague, Kyoto, Cape Town, Miami, Chicago, plus beaches, airports and ski areas.
3. Never add a camera for a famous place unless a real, embeddable stream exists and its location is confirmed.

## Authority and outreach (no link schemes)

| Target | Offer | Ask |
|---|---|---|
| Camera owners already listed (EarthCam, Africam, NamibiaCam, Bird Watching HQ, Mobotix Webcams Russia, Tokyo Views, Cityscape Live and others) | "We feature your camera with full credit and a link to your channel" | A mention or link on their channel or site, if they wish |
| Tourism boards and city sites for covered cities | A page showing their city live, with local time and context | Inclusion in their "live views" or visitor resources |
| Travel bloggers writing about covered places | A ready link to the live view of the place they write about | A link in the relevant article |
| Teachers and educational resources (geography, wildlife) | Wildlife and world-city pages as a classroom resource | Listing on resource pages |
| Communities (Reddit, forums) | Share a specific camera where self-promotion rules allow, adding context | Nothing; just genuine value |

Do not buy links, exchange links, mass-submit to directories, or post AI-written guest articles.
