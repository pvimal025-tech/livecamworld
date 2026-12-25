# Japan camera research and expansion, 16 December 2026

Scope: add verified public Japanese live webcams to the static data (`src/data/cameras.json`, `src/data/cities.json`). No database, backend, API or dependency was added.

## Counts

| | Number |
|---|---|
| Japan cameras before | 86 |
| Candidate streams examined | 252 |
| Added (VERIFIED_READY) | 131 |
| Expired streams updated (same page, new video) | 1 (Ishigaki 730 Crossing) |
| Existing camera marked offline, no replacement found | 1 (Matsumoto Castle, Honmaru Garden) |
| Duplicates skipped | 81 |
| Invalid sources (news, archives, members-only) | 26 |
| Rejected as low value (car parks, indoor, construction) | 10 |
| Offline | 2 |
| Pending verification | 1 |
| **Japan cameras now** | **217** |
| All cameras now | 706 |

Every stream with its classification: [japan-candidates-2026-12-16.csv](japan-candidates-2026-12-16.csv). Added cameras with watch URL, embed URL, page URL, operator channel and check time: [japan-new-cameras-2026-12-16.csv](japan-new-cameras-2026-12-16.csv).

## Method

1. All 86 existing Japan cameras were re-checked on their YouTube watch pages. Two had ended: Ishigaki 730 Crossing (replaced by the same channel's new stream, page kept) and Matsumoto Castle Honmaru Garden (no replacement, marked offline and kept).
2. The `/streams` tab of every existing operator channel (74) and of the channels named in the brief (Shibuya Television, TBS NEWS DIG, Asahi Shimbun, Kyoto city tourism channels, Television Yamanashi and others) was read for streams that are live now. YouTube search pages were not used.
3. Each candidate's watch page was read on 16 December 2026 (UTC): live now, embedding allowed, available countries, channel identity and the owner's description. All added streams were live, embeddable and available in 249 countries.
4. Descriptions were scanned for reuse terms. Tokyo Views LIVE and KTV Kawaguchiko say "無断転載禁止" (no unauthorised reproduction). As for the KTV and Tokyo Views cameras already listed, these were added because they are shown only in YouTube's own embedded player, and each camera's notes record the wording. Kyoto's "not recorded or stored" text is a privacy note, not a restriction.
5. Location comes from the owner's title and description; coordinates from OpenStreetMap. Where a landmark was not found within 40 km of its city, the camera uses the city centre and its notes say so.
6. Duplicates were checked by video ID, slug, operator and viewpoint.

Limits: viewer counts and search volumes were not collected, so none are reported. Directory sites in the brief (incctokyo, livetokyo, webcamjapan and others) were not scraped; the operators they point to were found directly on YouTube. Playback inside the site's own player was not tested in a browser for these streams. Fujiyama.TV and the fujisan-climb.jp cameras use their own players, not YouTube, so they were not added; Fujiyama.TV asks commercial users to contact it first.

## Japan cameras by prefecture

| Prefecture | Cameras |
|---|---|
| Tokyo | 45 |
| Gunma | 24 |
| Kyoto | 23 |
| Hokkaido | 17 |
| Yamanashi | 16 |
| Kanagawa | 15 |
| Ishikawa | 10 |
| Osaka | 10 |
| Shizuoka | 9 |
| Hiroshima | 7 |
| Okinawa | 7 |
| Hyogo | 5 |
| Nagano | 5 |
| Nagasaki | 4 |
| Aichi | 3 |
| Miyagi | 3 |
| Chiba | 2 |
| Fukuoka | 2 |
| Kagoshima | 2 |
| Tochigi | 2 |
| Wakayama | 2 |
| Gifu | 1 |
| Ibaraki | 1 |
| Miyazaki | 1 |
| Shimane | 1 |

## Japan cameras by city

| City | Prefecture | Cameras |
|---|---|---|
| Tokyo | Tokyo | 45 |
| Kyoto | Kyoto | 23 |
| Kusatsu | Gunma | 16 |
| Osaka | Osaka | 10 |
| Fujikawaguchiko | Yamanashi | 8 |
| Sapporo | Hokkaido | 8 |
| Katashina | Gunma | 7 |
| Kamakura | Kanagawa | 6 |
| Kanazawa | Ishikawa | 6 |
| Kobe | Hyogo | 5 |
| Hiroshima | Hiroshima | 4 |
| Nagasaki | Nagasaki | 4 |
| Naha | Okinawa | 4 |
| Shimoda | Shizuoka | 4 |
| Fujiyoshida | Yamanashi | 3 |
| Hakodate | Hokkaido | 3 |
| Matsumoto | Nagano | 3 |
| Sendai | Miyagi | 3 |
| Zushi | Kanagawa | 3 |
| Atami | Shizuoka | 2 |
| Fujisawa | Kanagawa | 2 |
| Fukuoka | Fukuoka | 2 |
| Hakone | Kanagawa | 2 |
| Hakui | Ishikawa | 2 |
| Ishigaki | Okinawa | 2 |
| Nagano | Nagano | 2 |
| Nagoya | Aichi | 2 |
| Nikko | Tochigi | 2 |
| Obihiro | Hokkaido | 2 |
| Otofuke | Hokkaido | 2 |
| Shirahama | Wakayama | 2 |
| Yamanakako | Yamanashi | 2 |
| Asahi | Chiba | 1 |
| Chitose | Hokkaido | 1 |
| Fuji | Shizuoka | 1 |
| Fujinomiya | Shizuoka | 1 |
| Hashima | Gifu | 1 |
| Hayama | Kanagawa | 1 |
| Kagoshima | Kagoshima | 1 |
| Kofu | Yamanashi | 1 |
| Mihara | Hiroshima | 1 |
| Minakami | Gunma | 1 |
| Miyajima | Hiroshima | 1 |
| Miyazaki | Miyazaki | 1 |
| Nago | Okinawa | 1 |
| Narita | Chiba | 1 |
| Oarai | Ibaraki | 1 |
| Oshino | Yamanashi | 1 |
| Shihoro | Hokkaido | 1 |
| Shobara | Hiroshima | 1 |
| Susono | Shizuoka | 1 |
| Suzu | Ishikawa | 1 |
| Tarumizu | Kagoshima | 1 |
| Tokoname | Aichi | 1 |
| Uenohara | Yamanashi | 1 |
| Wajima | Ishikawa | 1 |
| Yasugi | Shimane | 1 |
| Yokosuka | Kanagawa | 1 |

## Japan cameras by category

| Category | Cameras |
|---|---|
| city-views | 56 |
| tourist-attractions | 25 |
| mountains | 21 |
| airports | 19 |
| beaches | 17 |
| sacred-sites | 15 |
| nature | 12 |
| traffic | 12 |
| weather-views | 12 |
| railways | 9 |
| ski-resorts | 9 |
| volcanoes | 5 |
| harbors | 4 |
| wildlife | 1 |

## Site changes

- Japanese cities now carry their prefecture in the optional `region` field. The Japan page (now over 60 cameras) shows 48 cameras mixed across cities, the top 24 cities and an "All cities by prefecture" list; city pages name the prefecture.
- The heading word is "state" for the USA, "prefecture" for Japan and "region" elsewhere.
- No new routes and no empty prefecture pages. All new city and camera pages are indexable and in the sitemap through the existing generator.
- Page titles still come from the existing title templates, for example "Japan Live Cams: Watch Free Live Webcams", so all countries stay consistent. The brief's suggested titles were not hard-coded.

## Remaining gaps and next sources

- Prefectures with no camera yet: Aomori, Iwate, Akita, Yamagata, Fukushima, Saitama, Niigata, Toyama, Fukui, Mie, Shiga, Nara, Tottori, Okayama, Yamaguchi, Tokushima, Kagawa, Ehime, Kochi, Saga, Kumamoto, Oita.
- Official channels still to locate by hand: Hakuba Valley and Niseko resorts, the Jigokudani snow monkey park, Mount Aso, Sakurajima observatories beyond MBC, Tokyo Skytree and Narita Airport (no live stream at the check).
- Pending owner decisions: none new. Fujiyama.TV needs contact before commercial use.
