# Italy camera research and expansion, 16 December 2026

Scope: add verified public Italian live webcams to the static data files (`src/data/cameras.json`, `src/data/cities.json`). No database, backend, API, admin page, paid service or dependency was added. No existing camera slug or URL changed. Nothing has been deployed.

## Counts

| | Number |
|---|---|
| Italy cameras before | 33 |
| Candidate streams examined (live streams on the YouTube channels found) | 145 |
| Added (VERIFIED_READY) | 39 |
| Duplicates skipped (already listed, or another stream of a listed view) | 63 |
| Embedding disabled | 1 |
| Invalid sources (not in Italy, compilations, slideshows, music, seismograph, members-only) | 42 |
| Expired streams replaced | 0 (all 33 existing Italy cameras were live at the re-check) |
| Offline / seasonal offline | 0 |
| Permission pending | 0 streams; whole providers listed below |
| **Italy cameras now** | **72** in 45 cities and towns across 10 of Italy's 20 regions |

The brief's first target of 150–200 cameras was **not reached**. See "Why the total is lower than the target" below.

## How each camera was checked

For every candidate, on 16 December 2026:

1. The YouTube watch page was fetched (allowed by YouTube's robots.txt) and its player data read: live now (`isLive`), live content, playable in embed, availability, channel, upload and live-start times, and the owner's title and description.
2. The oEmbed endpoint was also checked, but oEmbed alone was not taken as proof.
3. The owner's description was read for location, viewpoint and any reuse notice.
4. Each stream was compared with the 33 existing Italy cameras by video ID, operator and viewpoint.
5. Coordinates came from OpenStreetMap Nominatim (1 request per second, generic user agent), restricted to Italy. A result more than 40 km from the town was rejected. Where only the town is known, the camera uses the town centre and its `notes` field says so.

Not done: playback inside the site's own player in a browser, and the YouTube Data API (no key used). Run `npm run verify:youtube -- --write` with a key before deploying.

## Rights handling

- Nine Weather Sicily streams, ten Umbria Webcam streams and one Live Cam Italia stream say in their descriptions that "duplication and distribution of this video are prohibited without permission". These are listed the same way as earlier "no unauthorised reproduction" notices (Japan): the site shows only the owner's official YouTube embed, which the owner has left enabled, with attribution and a link to YouTube. The stream is not copied, downloaded or re-hosted. Each camera's `notes` field records the notice. **Owner decision:** if you prefer to ask these operators first, set those cameras to `listed: false` (Weather Sicily: redazione@weathersicily.it, per its descriptions). No outreach was sent.
- Vatican City and San Marino: no candidate stream was found, so none were classified as Italian.
- Time zone: all new cities use `Europe/Rome` (no fixed UTC offset).

## Providers not used (discovery only)

| Provider | Status | Reason |
|---|---|---|
| SkylineWebcams | PERMISSION_PENDING | Terms forbid embedding or re-use without an agreement; streams are proprietary. Not extracted. |
| Paesaggi Digitali | PERMISSION_PENDING | Terms restrict re-use. |
| EarthCam | Not used | Proprietary player; its YouTube channel had no live Italy camera. |
| feratel, Panomax, Roundshot, PanoCloud | Not used | Proprietary panorama players or still-image slideshows, not embeddable live video. |
| Municipal and tourist-board webcams on their own sites | Not used | Mostly image refreshes or proprietary players; would need permission. |

## Why the total is lower than the target

Most Italian public webcams are run through SkylineWebcams, feratel or similar networks that do not allow third-party embedding. On YouTube, the live Italian webcam supply found through the channel pages is concentrated in a few operators: I Love You Venice, Webcam Italia, Weather Sicily, Umbria Webcam, Live Cam Italia, Webcam Marina, Cam from Italy and LiguriaLiveRail. In total 204 YouTube channel handles were tried; apart from the channels listed above, they did not exist or had no live Italian webcam stream. Reaching 150+ would need permission agreements (SkylineWebcams, regional tourist boards, ski resorts) or a YouTube Data API key to search more widely.

## Cameras by region

| Region | Cameras |
|---|---|
| Veneto | 19 |
| Umbria | 12 |
| Sicily | 11 |
| Liguria | 10 |
| Emilia-Romagna | 5 |
| Tuscany | 5 |
| Apulia | 3 |
| Lazio | 3 |
| Piedmont | 3 |
| Lombardy | 1 |

Regions with no camera yet: Aosta Valley, Trentino-South Tyrol, Friuli-Venezia Giulia, Marche, Abruzzo, Molise, Campania, Basilicata, Calabria, Sardinia. No region page was created, so there are no empty or thin pages.

## Cameras by city

| City | Cameras |
|---|---|
| Venice | 15 |
| Assisi | 4 |
| Chioggia | 3 |
| Rome | 3 |
| Albissola Marina | 2 |
| Floresta | 2 |
| Gallipoli | 2 |
| Lido di Camaiore | 2 |
| Petralia Sottana | 2 |
| Varazze | 2 |
| Alassio | 1 |
| Bevagna | 1 |
| Brescia | 1 |
| Brisighella | 1 |
| Catania | 1 |
| Cefalù | 1 |
| Chiavari | 1 |
| Genoa | 1 |
| Gualdo Tadino | 1 |
| Gubbio | 1 |
| Imperia | 1 |
| Jesolo | 1 |
| Lampedusa | 1 |
| Lido Adriano | 1 |
| Limone Piemonte | 1 |
| Linguaglossa | 1 |
| Lizzano in Belvedere | 1 |
| Mascali | 1 |
| Mondovì | 1 |
| Montalcino | 1 |
| Montefalco | 1 |
| Nicolosi | 1 |
| Orvieto | 1 |
| Palermo | 1 |
| Pavullo nel Frignano | 1 |
| Perugia | 1 |
| Piediluco | 1 |
| Pisa | 1 |
| Rapallo | 1 |
| Rimini | 1 |
| Santa Cesarea Terme | 1 |
| Sauze di Cesana | 1 |
| Savona | 1 |
| Todi | 1 |
| Viareggio | 1 |

## Cameras by category

| Category | Cameras |
|---|---|
| city-views | 20 |
| harbors | 11 |
| beaches | 10 |
| tourist-attractions | 9 |
| mountains | 6 |
| volcanoes | 5 |
| sacred-sites | 3 |
| ski-resorts | 3 |
| nature | 2 |
| weather-views | 2 |
| railways | 1 |

## New cameras

| Camera | Place | Category | Operator | Checked |
|---|---|---|---|---|
| [Palermo Teatro Massimo Panorama](https://globelivecams.com/camera/palermo-teatro-massimo/) | Palermo, Sicily | city-views | Weather Sicily | 2026-12-16 08:20 UTC |
| [Floresta North-East Panorama, Nebrodi](https://globelivecams.com/camera/floresta-nebrodi-north-east/) | Floresta, Sicily | mountains | Weather Sicily | 2026-12-16 08:20 UTC |
| [Mount Etna from Floresta](https://globelivecams.com/camera/floresta-etna-north-view/) | Floresta, Sicily | volcanoes | Weather Sicily | 2026-12-16 08:20 UTC |
| [Etna South, Rifugio Sapienza](https://globelivecams.com/camera/etna-south-rifugio-sapienza/) | Nicolosi, Sicily | volcanoes | Weather Sicily | 2026-12-16 08:20 UTC |
| [Etna North, Piano Provenzana](https://globelivecams.com/camera/etna-north-piano-provenzana/) | Linguaglossa, Sicily | volcanoes | Weather Sicily | 2026-12-16 08:20 UTC |
| [Etna East from Nunziata di Mascali](https://globelivecams.com/camera/etna-east-nunziata-di-mascali/) | Mascali, Sicily | volcanoes | Weather Sicily | 2026-12-16 08:20 UTC |
| [Piano Battaglia from Rifugio Grifone](https://globelivecams.com/camera/piano-battaglia-rifugio-grifone/) | Petralia Sottana, Sicily | ski-resorts | Weather Sicily | 2026-12-16 08:20 UTC |
| [Piano Battaglia Plateau, Madonna delle Nevi](https://globelivecams.com/camera/piano-battaglia-madonna-delle-nevi/) | Petralia Sottana, Sicily | ski-resorts | Weather Sicily | 2026-12-16 08:20 UTC |
| [Cefalù Cathedral Panorama](https://globelivecams.com/camera/cefalu-cathedral-panorama/) | Cefalù, Sicily | tourist-attractions | Weather Sicily | 2026-12-16 08:20 UTC |
| [Todi Piazza del Popolo](https://globelivecams.com/camera/todi-piazza-del-popolo/) | Todi, Umbria | tourist-attractions | Umbria Webcam | 2026-12-16 08:20 UTC |
| [Gualdo Tadino Piazza Martiri della Libertà](https://globelivecams.com/camera/gualdo-tadino-piazza-martiri/) | Gualdo Tadino, Umbria | city-views | Umbria Webcam | 2026-12-16 08:20 UTC |
| [Montefalco Piazza del Comune](https://globelivecams.com/camera/montefalco-piazza-del-comune/) | Montefalco, Umbria | city-views | Umbria Webcam | 2026-12-16 08:20 UTC |
| [Assisi Town Panorama](https://globelivecams.com/camera/assisi-town-panorama/) | Assisi, Umbria | city-views | Umbria Webcam | 2026-12-16 08:20 UTC |
| [Assisi Piazza San Rufino](https://globelivecams.com/camera/assisi-piazza-san-rufino/) | Assisi, Umbria | sacred-sites | Umbria Webcam | 2026-12-16 08:20 UTC |
| [Assisi Piazza del Comune](https://globelivecams.com/camera/assisi-piazza-del-comune/) | Assisi, Umbria | tourist-attractions | Umbria Webcam | 2026-12-16 08:21 UTC |
| [Assisi Basilica of San Francesco](https://globelivecams.com/camera/assisi-basilica-san-francesco/) | Assisi, Umbria | sacred-sites | Umbria Webcam | 2026-12-16 08:21 UTC |
| [Perugia Piazza IV Novembre](https://globelivecams.com/camera/perugia-piazza-iv-novembre/) | Perugia, Umbria | tourist-attractions | Umbria Webcam | 2026-12-16 08:20 UTC |
| [Lake Piediluco](https://globelivecams.com/camera/lago-di-piediluco/) | Piediluco, Umbria | nature | Umbria Webcam | 2026-12-16 08:21 UTC |
| [Gubbio Piazza Grande](https://globelivecams.com/camera/gubbio-piazza-grande/) | Gubbio, Umbria | tourist-attractions | Umbria Webcam | 2026-12-16 08:21 UTC |
| [Bevagna Old Town](https://globelivecams.com/camera/bevagna-live/) | Bevagna, Umbria | city-views | Umbria Webcam | 2026-12-16 08:21 UTC |
| [Orvieto Piazza del Duomo](https://globelivecams.com/camera/orvieto-piazza-del-duomo/) | Orvieto, Umbria | sacred-sites | Umbria Webcam | 2026-12-16 08:21 UTC |
| [Lido di Camaiore & Apuan Alps](https://globelivecams.com/camera/lido-di-camaiore-apuan-alps/) | Lido di Camaiore, Tuscany | mountains | Live Cam Italia | 2026-12-16 08:21 UTC |
| [Lido di Camaiore Pier & Beach](https://globelivecams.com/camera/lido-di-camaiore-pier-beach/) | Lido di Camaiore, Tuscany | beaches | Live Cam Italia | 2026-12-16 08:21 UTC |
| [Santa Cesarea Terme & Strait of Otranto](https://globelivecams.com/camera/santa-cesarea-terme-otranto-channel/) | Santa Cesarea Terme, Apulia | beaches | Live Cam Italia | 2026-12-16 08:21 UTC |
| [Montalcino Vineyards, Camigliano](https://globelivecams.com/camera/montalcino-camigliano-vineyards/) | Montalcino, Tuscany | nature | Live Cam Italia | 2026-12-16 08:21 UTC |
| [Rimini Torre Pedrera Beach](https://globelivecams.com/camera/rimini-torre-pedrera-beach/) | Rimini, Emilia-Romagna | beaches | Live Cam Italia | 2026-12-16 08:21 UTC |
| [Limone Piemonte, San Giovanni](https://globelivecams.com/camera/limone-piemonte-san-giovanni/) | Limone Piemonte, Piedmont | ski-resorts | Live Cam Italia | 2026-12-16 08:21 UTC |
| [Mondovì & Monte Mondolè](https://globelivecams.com/camera/mondovi-monte-mondole/) | Mondovì, Piedmont | mountains | Live Cam Italia | 2026-12-16 08:21 UTC |
| [Brescia from the Castle Hill](https://globelivecams.com/camera/brescia-castle-panorama/) | Brescia, Lombardy | city-views | Live Cam Italia | 2026-12-16 08:21 UTC |
| [Genoa Nervi from Sant'Ilario](https://globelivecams.com/camera/genoa-nervi-sant-ilario/) | Genoa, Liguria | city-views | Live Cam Italia | 2026-12-16 08:21 UTC |
| [Grangesises near Sestriere](https://globelivecams.com/camera/sestriere-grangesises/) | Sauze di Cesana, Piedmont | mountains | Live Cam Italia | 2026-12-16 08:21 UTC |
| [Savona RailCam](https://globelivecams.com/camera/savona-railcam/) | Savona, Liguria | railways | LiguriaLiveRail | 2026-12-16 08:21 UTC |
| [Rapallo Porto Carlo Riva](https://globelivecams.com/camera/rapallo-porto-carlo-riva/) | Rapallo, Liguria | harbors | Webcam Marina | 2026-12-16 08:21 UTC |
| [Porto di Pisa Marina](https://globelivecams.com/camera/pisa-porto-di-pisa-marina/) | Pisa, Tuscany | harbors | Webcam Marina | 2026-12-16 08:21 UTC |
| [Marina di Alassio, Porto Luca Ferrari](https://globelivecams.com/camera/alassio-marina-luca-ferrari/) | Alassio, Liguria | harbors | Webcam Marina | 2026-12-16 08:21 UTC |
| [Marina di Varazze](https://globelivecams.com/camera/varazze-marina/) | Varazze, Liguria | harbors | Webcam Marina | 2026-12-16 08:21 UTC |
| [Marina di Chiavari](https://globelivecams.com/camera/chiavari-marina/) | Chiavari, Liguria | harbors | Webcam Marina | 2026-12-16 08:21 UTC |
| [Viareggio Seafront & Port](https://globelivecams.com/camera/viareggio-lega-navale/) | Viareggio, Tuscany | harbors | Cam from Italy | 2026-12-16 08:20 UTC |
| [Albissola Marina, Rio Sodino Beach](https://globelivecams.com/camera/albissola-marina-rio-sodino/) | Albissola Marina, Liguria | beaches | Cam from Italy | 2026-12-16 08:20 UTC |

Full data, including video IDs, embed URLs, coordinates and channel URLs: `italy-new-cameras-2026-12-16.csv`. Every candidate and its classification: `italy-candidates-2026-12-16.csv`.

## Site, SEO, GEO and AEO changes

- 31 new Italian city pages (`/italy-live-cams/{city}/`), each with at least one live camera and an original description. Existing Italian cities now carry a `region` value, so the Italy page groups all cities under "All cities by region" and city pages name their region in the intro and the geo placename.
- The Italy country page uses the existing template (built for the US and Japan): 48 cameras mixed from different cities, a "These are 48 of the N cameras" note, top cities, and every city by region. Counts are computed from the data, not hardcoded.
- Titles: the brief suggests titles such as "Italy Live Webcams – Venice, Rome & Scenic Live Cameras". The existing template title ("Italy Live Cams: Watch Free Live Webcams | GlobeLiveCams") was kept, because all country pages share one tested, unique pattern. Changing it is a separate owner decision.
- Structured data: the existing ItemList, VideoObject and Place markup now covers the new cameras automatically. No new schema type was added.
- Sitemaps: new camera and city URLs enter `sitemap-cameras.xml` and `sitemap-places.xml` automatically. No noindex page was added to a sitemap.
- Every new camera page names its operator and links to the YouTube source, as on all other camera pages.

## Tests and build

`npm run build` (data validation, Astro build, dist checks) passed on 16 December 2026: 1181 pages, 1149 sitemap URLs, 32 noindex pages, "All checks passed". The Italy page is 117 KB; the largest category page (city-views) is 181 KB, under the 330 KB limit.

## Future sources

- Ask SkylineWebcams for an embedding agreement (largest Italian network).
- Regional tourist boards and ski areas (Dolomiti Superski, Valle d'Aosta, Trentino) that publish YouTube live streams under permission.
- A YouTube Data API key, to search for live Italian streams by region and re-check all cameras on a schedule.
- Re-check the Norcia camera (embedding disabled) and the I Love You Venice channel for new viewpoints.
