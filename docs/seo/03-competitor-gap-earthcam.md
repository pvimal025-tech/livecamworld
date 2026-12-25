# 3. Competitor gap analysis: EarthCam and other directories

Research date: 9 December 2026. Pages read: earthcam.com homepage, `/network/`, and the Times Square North 4K camera page. The reading tool returned page text but not the HTML `<head>`, so EarthCam's titles, meta descriptions and structured data were **not** checked. One EarthCam camera URL from the homepage redirected to a 404. Other directories were seen only in a small web search sample, not studied page by page.

No EarthCam text, images or branding were copied.

## What EarthCam does

| Area | Observation |
|---|---|
| Brand and trust | Operating since 1996 ("Copyright 1996-2026"), About, press releases, media usage, apps for TV platforms, social profiles, "Join Network" for camera owners |
| Homepage | Editorial sections (Spotlight, City Skylines, Land & Sea, time-lapses, user cams) with view counts on cards; map search link; collapsed search box. No visible country or city taxonomy on the homepage |
| Camera pages | URL pattern `/{country}/{state}/{city}/{venue}/?cam={id}`: one page per venue, cameras chosen by query parameter. H1 is the camera name. A short marketing paragraph, live weather, view and like counts, time-lapse and archive links, report button |
| Listing pages | `/network/?page=...` with tabs (Trending, United States, Worldwide). The camera grid loads with JavaScript: the static HTML contains no camera links |
| Own cameras | EarthCam operates many of its cameras, so it is the original source and ranks for them |

Competitors seen in search samples: SkylineWebcams (many language versions, category pages such as beach and surf cams), Africam and fan directories for wildlife, official landmark sites (Empire State Building, National Park Service).

## Gaps GlobeLiveCams can win on

| Opportunity | EarthCam | GlobeLiveCams now | Next step |
|---|---|---|---|
| Crawlable listings | Network grid loads by JavaScript | Every list is static HTML with real links | Keep it that way |
| One URL per camera | Cameras share a venue URL via `?cam=` | Clean `/camera/{id}/` per camera | Keep |
| Honest status | View counts, no visible last-check date | "Live at last check" with the date, verification labels | Keep; re-check cameras regularly |
| Source attribution | Mostly own cameras | Every page names and links the owner | Keep |
| Location and time facts | Weather widget; no visible local time on the page read | Local time, coordinates (when verified), city and country background | Add weather later only from a reliable free source |
| Country, city and type navigation | Not prominent | Country, city, continent, map and 7 type pages | Grow with verified cameras |
| Mobile and speed | Not measured | Static pages, no web fonts, click-to-play video | Measure with PageSpeed Insights after launch |
| Answer-ready content | Short descriptions | Direct answer sentence and FAQ per page | Keep answers data-driven |

## Gaps where GlobeLiveCams is behind

| Gap | Why it matters | Honest path |
|---|---|---|
| Brand age and authority (30 years vs weeks) | Head terms favour trusted brands | Links from camera owners and travel sites (see roadmap); no shortcut |
| Own cameras | Owners are the original source | Partner with camera owners; offer to list and credit them |
| Coverage (EarthCam: hundreds of cams) | Breadth wins head terms | Verify the 11 pending cameras first, then add verified ones city by city |
| Languages (SkylineWebcams) | Non-English searches | Translation pilot only when complete (see roadmap) |
| Time-lapses, archives, weather | Repeat visits | Not possible without owning cameras; link owners' archives where they exist |
