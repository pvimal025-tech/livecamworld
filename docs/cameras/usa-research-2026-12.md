# USA camera research and expansion, 16 December 2026

Scope: find, verify and add public US live webcams to the static data files (`src/data/cameras.json`, `src/data/cities.json`). No database, backend, API or new dependency was added.

## Counts

| | Number |
|---|---|
| US cameras before | 36 |
| Candidate streams found (live on owner channels) | 263 |
| Added (VERIFIED_READY) | 145 |
| Duplicates (already listed or same viewpoint) | 31 |
| Expired streams updated | 0 |
| Permission pending (reuse or commercial-use bans) | 51 |
| Embedding disabled | 12 |
| Offline | 1 |
| Invalid source (news, meetings, compilations) | 9 |
| Pending verification (location or privacy unclear) | 6 |
| Outside the US (not added in this pass) | 8 |
| **US cameras now** | **181** |
| All cameras now | 575 |

The full list with a classification for each stream is in [usa-candidates-2026-12-16.csv](usa-candidates-2026-12-16.csv). The added cameras, with page URLs, sources and verification dates, are in [usa-new-cameras-2026-12-16.csv](usa-new-cameras-2026-12-16.csv).

## How streams were found and checked

1. Channel discovery: the public `/@handle/streams` tab of the owner channels in the brief and of further official channels (resorts, cities, aquariums, TV stations, Explore.org, Cornell Lab). These pages are allowed by YouTube's robots.txt. YouTube search (`/results`) was not used for this pass.
2. Every candidate's watch page was read on 16 December 2026 (UTC): live now (`isLiveNow`), embedding allowed (`playableInEmbed`), available countries, channel identity and the owner's description.
3. Descriptions were scanned for reuse, re-streaming and commercial-use bans. Channels with such terms were not added.
4. Location comes only from the owner's title and description. Coordinates come from OpenStreetMap (Nominatim). Where a landmark could not be found, the camera uses its town centre, and the camera's notes say so.
5. Duplicates were checked against every YouTube video id already in the data, the camera slugs and the viewpoints.

Not done: playback inside the site's player in a headless browser was not run for these 145 streams. Streams that are live and embeddable on YouTube normally play, but this is not proof that they do. Run `npm run verify:youtube -- --write` before deploying.

## US cameras by state

| State | Cameras |
|---|---|
| California | 34 |
| Florida | 21 |
| Colorado | 16 |
| Wyoming | 14 |
| Maine | 12 |
| New York | 11 |
| Utah | 11 |
| Idaho | 6 |
| South Carolina | 6 |
| Washington | 6 |
| Hawaii | 4 |
| Iowa | 4 |
| Texas | 4 |
| New Jersey | 3 |
| Pennsylvania | 3 |
| Alabama | 2 |
| Illinois | 2 |
| Louisiana | 2 |
| Minnesota | 2 |
| Vermont | 2 |
| Wisconsin | 2 |
| Alaska | 1 |
| Delaware | 1 |
| District of Columbia | 1 |
| Indiana | 1 |
| Kentucky | 1 |
| Michigan | 1 |
| Missouri | 1 |
| Montana | 1 |
| Nevada | 1 |
| New Hampshire | 1 |
| New Mexico | 1 |
| North Carolina | 1 |
| North Dakota | 1 |
| Tennessee | 1 |

States without a camera yet: Arizona, Arkansas, Connecticut, Georgia, Kansas, Maryland, Massachusetts, Mississippi, Nebraska, Ohio, Oklahoma, Oregon, Rhode Island, South Dakota, Virginia, West Virginia.

## US cameras by city

| City | State | Cameras |
|---|---|---|
| Monterey | California | 11 |
| Solitude | Utah | 10 |
| Jackson | Wyoming | 9 |
| Mammoth Lakes | California | 9 |
| New York | New York | 8 |
| Deerfield Beach | Florida | 7 |
| Steamboat Springs | Colorado | 7 |
| Carrabassett Valley | Maine | 6 |
| Los Angeles | California | 5 |
| Aspen | Colorado | 4 |
| Ellsworth | Maine | 4 |
| McCall | Idaho | 4 |
| Myrtle Beach | South Carolina | 4 |
| Seattle | Washington | 4 |
| Key Largo | Florida | 3 |
| Volcano, Hawaii | Hawaii | 3 |
| Auburn | Alabama | 2 |
| Bettendorf | Iowa | 2 |
| Breckenridge | Colorado | 2 |
| Chicago | Illinois | 2 |
| Friday Harbor | Washington | 2 |
| Greenville | South Carolina | 2 |
| Hollywood, Florida | Florida | 2 |
| Houston | Texas | 2 |
| Islamorada | Florida | 2 |
| Ithaca | New York | 2 |
| Key West | Florida | 2 |
| Matinicus Isle | Maine | 2 |
| Milwaukee | Wisconsin | 2 |
| New Orleans | Louisiana | 2 |
| Philadelphia | Pennsylvania | 2 |
| San Francisco | California | 2 |
| Swan Valley | Idaho | 2 |
| Alpine | Wyoming | 1 |
| Alta | Wyoming | 1 |
| Avalon | California | 1 |
| Bemidji | Minnesota | 1 |
| Berkeley | California | 1 |
| Big Pine Key | Florida | 1 |
| Boulder | Colorado | 1 |
| Bretton Woods | New Hampshire | 1 |
| Buffalo | New York | 1 |
| Burlington | Vermont | 1 |
| Colchester | Vermont | 1 |
| Conroe | Texas | 1 |
| Decorah | Iowa | 1 |
| Ely | Minnesota | 1 |
| Fort Myers | Florida | 1 |
| Galveston | Texas | 1 |
| Gaylord | Michigan | 1 |
| Haleʻiwa | Hawaii | 1 |
| Hartford | Tennessee | 1 |
| Homosassa Springs | Florida | 1 |
| Huntington Beach | California | 1 |
| Jamestown | North Dakota | 1 |
| Kansas City | Missouri | 1 |
| Kitty Hawk | North Carolina | 1 |
| Laramie | Wyoming | 1 |
| Las Vegas | Nevada | 1 |
| Long Beach | California | 1 |
| Madison | Indiana | 1 |
| Marathon | Florida | 1 |
| Miami | Florida | 1 |
| Missoula | Montana | 1 |
| Moose | Wyoming | 1 |
| Nederland | Colorado | 1 |
| Pacifica | California | 1 |
| Park City | Utah | 1 |
| Rehoboth Beach | Delaware | 1 |
| Roswell | New Mexico | 1 |
| Santa Monica | California | 1 |
| Scottsville | Kentucky | 1 |
| Seaside Heights | New Jersey | 1 |
| Shanksville | Pennsylvania | 1 |
| Spirit Lake | Iowa | 1 |
| Telluride | Colorado | 1 |
| Teton Village | Wyoming | 1 |
| Valdez | Alaska | 1 |
| Ventura | California | 1 |
| Washington, D.C. | District of Columbia | 1 |
| Weehawken | New Jersey | 1 |
| Wildwood | New Jersey | 1 |

## US cameras by category

| Category | Cameras |
|---|---|
| ski-resorts | 47 |
| city-views | 33 |
| wildlife | 27 |
| beaches | 23 |
| harbors | 12 |
| tourist-attractions | 12 |
| nature | 11 |
| mountains | 4 |
| weather-views | 4 |
| volcanoes | 3 |
| airports | 2 |
| traffic | 2 |
| railways | 1 |

## Site changes

- `src/lib/data.ts`: optional `region` field on cities (state, province or region). `mixedByCountry` takes an optional key so lists can be mixed by city.
- `src/pages/[country]/index.astro`: country pages with more than 60 cameras show 48 verified cameras mixed across cities, the top 24 city cards and an "All cities by state" list linking every city page. The ItemList JSON-LD matches the cards shown. Smaller countries look the same as before.
- `src/pages/[country]/[city].astro`: the state appears in the intro sentence and in the geo placename meta tag.
- No new routes. No state pages were created, so there are no empty or thin state pages. Every new city has at least one verified camera, so each city page is indexable and in the sitemap automatically.
- New camera and city pages enter `sitemap.xml` through the existing generator.

## Not added, and why

- **Virtual Railfan** (29 live US train cams): reuse ban in its terms, already on the rejection list.
- **Duluth Harbor Cam** (19 cams in Duluth and Two Harbors, Minnesota): bans commercial use. Needs the owner's permission if the site carries ads.
- **PTZtv** (Key West, Miami airport, Morgan Hill): no re-streaming, all rights reserved; already pending an owner decision. The Port Miami stream also has embedding off.
- **See Jackson Hole**: 10 of its cameras (including two Jackson Town Square views and three Grand Targhee cams) have embedding turned off. Its embeddable cameras were added.
- **Maui Live Cam (Whaler Condo)**: embedding turned off.
- **Huntington Beach Lifeguard HQ**: offline at the check.
- Zoo pages (San Diego, Houston, Smithsonian, Reid Park, Maryland, Bronx), the Waikiki Aquarium and Big Bear: no live YouTube stream at the check, or the stream uses the zoo's own player, which this site cannot embed.
- Handles that returned HTTP 404: @staugustinelivecam, @NebraskaGameParks, @smithsonianszoo, @aquariumofpacific, plus guessed tourism handles. Their official channel URLs need to be found by hand.

## Recommended next sources

- City and county government channels (Clearwater, Daytona Beach, St. Augustine, Delray Beach, Gulf Shores, Ocean City MD, Virginia Beach).
- Ski resorts with official stream channels in Vermont, New Hampshire, Utah, Lake Tahoe and the Pacific Northwest.
- TV station 24/7 tower cams (ABC, NBC and CBS owned stations), excluding newscasts.
- States with no camera yet, listed above.
- Asking Duluth Harbor Cam, PTZtv and Virtual Railfan for written permission, if the owner wants them.
