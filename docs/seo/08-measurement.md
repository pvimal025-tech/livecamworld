# 8. Measurement: events, reports and targets

## What is already running

- Tag Manager container `GTM-W839J4LP` loads once on every page. Checked on 14 December 2026: it contains the GA4 tag `G-W9DD0M5NQV`.
- **Keep `SITE.analytics.ga4` empty.** Filling it in would count every visit twice.
- Analytics storage is denied by default in the EEA, UK and Switzerland. There is **no consent banner yet**, so cookies are never granted there and GA4 under-reports those visitors. Add a Google-certified consent platform through Tag Manager to fix this.
- In GA4 → Admin → Data streams → Enhanced measurement → Page views → Advanced, switch off **"Page changes based on browser history events"**. The filters on `/cameras/` update the address without loading a page, and each change could be counted as a page view.

## Events the site sends (`dataLayer`)

| Event | When | Parameters |
|---|---|---|
| `camera_view` | A camera page opens | `camera_id`, `camera_country`, `camera_city`, `camera_category`, `camera_status` |
| `camera_play_click` | Our play button is pressed | same as above |
| `source_click` | The owner's YouTube link is clicked | same as above |
| `select_content` | A link to a camera, country, city, continent or type page is clicked, in English or on a translated page (`/ja/…`, since 2026-12-24) | `content_type`, `item_id` (path), `list_name` (the section, for example "Nearby cameras"; `offline_alternatives` for the live cameras suggested on an offline camera page) |
| `map_filter` | A continent button on the map is pressed | `continent` |
| `filter_cameras` | A filter on `/cameras/` is changed | `filter_name`, `filter_value` |
| `search` | The results page opens with a search | `search_term` |
| `share` | A share option is used (native share sheet, copy link, X, Facebook, WhatsApp; opening the menu is not counted) | `method`, `content_type`, `item_id` |
| `camera_like` / `camera_unlike` | The Like button under a camera player is switched on or off (the like itself is stored only on the visitor's device) | camera parameters |

`camera_play_click` counts button presses. It does **not** show that the stream played or for how long: that would need the YouTube player API. There is no language event because the site has one language.

## Connect the events to GA4 (Tag Manager, once)

The events reach Tag Manager already, but GA4 receives them only after this step:

1. Triggers → New → Custom Event. Event name: `^(camera_view|camera_play_click|source_click|select_content|map_filter|filter_cameras|search|share|camera_like|camera_unlike)$`, tick "Use regex matching".
2. Variables → New → Data Layer Variable for each parameter in the table.
3. Tags → New → GA4 Event. Measurement ID `G-W9DD0M5NQV`, event name `{{Event}}`, add the parameters, use the trigger from step 1.
4. Test with Preview, then publish.
5. In GA4 → Admin → Custom definitions, register `camera_id`, `camera_country`, `camera_category`, `content_type` and `list_name`. Mark `camera_play_click` as a key event.

## Dashboard specification

Build one Looker Studio report with Search Console and GA4 as sources. Record the first full month as the baseline; do not set numeric targets before it exists.

| Measure | Source | Split by | Check |
|---|---|---|---|
| Impressions, clicks, CTR, average position | Search Console → Performance | page type (URL contains `/camera/`, `-live-cams/`, `/live-cams/`), country, device | weekly |
| Branded and non-branded searches | Performance, query filter containing / not containing `globelivecams\|globe live cams` | | monthly |
| Keyword groups | Performance, queries grouped with `keyword-map.csv` | main page per keyword | monthly |
| Indexed pages | Search Console → Pages, choose each sitemap | pages, places, categories, cameras | weekly |
| Video indexing | Search Console → Video pages | expect "no video" while the player loads on click | monthly |
| Landing pages and engagement | GA4 → Landing page, medium = organic | country | monthly |
| Camera use | GA4 → `camera_play_click` ÷ `camera_view` | `camera_id` | monthly |
| AI referrals | GA4 → Traffic acquisition, source matches `chatgpt\.com\|perplexity\.ai\|copilot\.microsoft\.com\|gemini\.google\.com\|claude\.ai` | landing page | monthly |
| Stream availability | `npm run seo:health` | live / offline | weekly |
| Core Web Vitals | Search Console → Core Web Vitals, PageSpeed Insights | mobile | monthly |

Many AI assistants send no referrer, so AI referral numbers are a minimum.
