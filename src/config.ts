/**
 * Site-wide settings. Edit these values before deploying.
 */
export const SITE = {
  name: 'GlobeLiveCams',
  /**
   * The one canonical address (no www, no trailing slash). Canonicals, Open Graph, schema, sitemap, robots.txt and
   * llms.txt are all built from it. Keep it in step with `site` in astro.config.mjs and the www redirect in
   * vercel.json and public/vercel.json; `npm run test:dist` fails if they disagree.
   */
  url: 'https://globelivecams.com',
  tagline: 'Explore the World Through Live Cameras.',
  description:
    'Discover publicly available live webcams from cities, beaches, mountains and landmarks around the world, organised by country, city and category.',
  locale: 'en',
  /** The mailbox must exist before launch. Leave empty to hide the email link. */
  contactEmail: 'contact@globelivecams.com',
  /** Only add genuine, active profiles: { name: 'X', url: 'https://...' } */
  social: [] as { name: string; url: string }[],
  /** Twitter/X handle without @, only if genuine. */
  twitterHandle: '',
  founded: '2026',
  /**
   * Search engine ownership checks. Paste only the content value of the meta tag each tool gives you:
   * Google Search Console (HTML tag method) and Bing Webmaster Tools. Empty = no tag.
   */
  verification: {
    google: '',
    bing: '',
  },
  /**
   * Google Analytics 4 measurement id, e.g. 'G-XXXXXXXXXX' from GA4 > Admin > Data streams. Empty = no analytics script.
   * Analytics cookies stay denied for visitors in the EEA, UK and Switzerland until they consent (Google Consent Mode),
   * and the privacy policy adds an Analytics section automatically.
   */
  analytics: {
    ga4: '',
    /**
     * Google Tag Manager container id ('GTM-XXXXXXX'). Loaded right after <head> on every page, with the same
     * consent defaults as above. Empty = no tag. Don't also set ga4 if the container already sends GA4 data.
     */
    gtm: 'GTM-W839J4LP',
  },
  /**
   * true: the YouTube player loads only after a visitor presses play (fast and private, but Google cannot see a video on
   * the page, so camera pages cannot rank as videos). false: the player is in the page from the start, /sitemap-videos.xml
   * is published, and YouTube receives data on every camera page view. Check your cookie consent setup before changing it.
   */
  loadPlayerOnClick: true,
  /**
   * true: on camera pages the player starts by itself, muted (browsers only allow muted autoplay), with no click.
   * Visitors in Europe (EEA, UK, Switzerland) see a consent bar first and keep the play button until they accept.
   * Search engines render the page like a visitor outside Europe, so they see the player, and /sitemap-videos.xml is published.
   */
  autoStartPlayer: true,
  /**
   * AI crawlers, see robots.txt. Search and answer bots (OAI-SearchBot, Claude-SearchBot, PerplexityBot...) are always
   * allowed. Set to true to also let the crawlers that collect text for AI model training read the site.
   * Owner decision 2026-12-20: true (all search engines, AI assistants and AI training crawlers may crawl).
   */
  allowAiTraining: true,
  /**
   * Browser key for the YouTube Data API (videos.list → liveStreamingDetails.concurrentViewers), used to show YouTube's
   * real "watching now" figure under live camera players. Owner decision 2026-12-23: published in the page on purpose.
   * It is protected in Google Cloud Console by a website restriction (https://globelivecams.com/* only) and an API
   * restriction (YouTube Data API v3 only); calls from anywhere else are refused. Free quota: 10,000 calls a day, one
   * per camera page view; when it runs out the figure is simply hidden. Set to '' to switch the feature off.
   */
  youtubeBrowserKey: 'AIzaSyCQTD6X2inXfLlx5dZOn3VUBJjk0M1L9Gw',
  /**
   * IndexNow key (Bing, Yandex, Seznam and others). Self-generated, not issued by anyone: the same value must be
   * served at /<key>.txt (public/<key>.txt). After a deploy, run `npm run indexnow` to report changed URLs.
   */
  indexNowKey: '7846da7abee61317e3a83a6e02993344',
};

/**
 * Google AdSense. Steps, in order:
 *  1. Apply: put your publisher id in `client` ('ca-pub-' followed by 16 digits, from AdSense > Account > Settings).
 *     This alone adds the <meta name="google-adsense-account"> verification tag and the Google line in /ads.txt.
 *     No ad code loads and no ads are shown. If AdSense asks you to verify with its code snippet instead, set
 *     `verification: 'script'`: the AdSense script then loads for verification only, still with no ad units.
 *  2. In AdSense > Privacy & messaging, publish the European regulations message (Google's own certified consent
 *     message, free) for the EEA, UK and Switzerland, before any ads are served there.
 *  3. After approval: create responsive display ad units in AdSense and paste each unit's slot id into `slots`.
 *  4. Set `enabled: true` and rebuild. The AdSense script then loads once per eligible page and the slots fill in.
 * Ads appear only on pages that pass the eligibility rules in src/lib/ads.ts (never on noindex, empty or offline
 * pages, or on camera pages without enough of our own content, as YouTube's developer policy III.G.1.d requires).
 * Layout preview without real ads: `npm run dev`, or `ADS_PREVIEW=1 npm run build`. Never in a normal build.
 */
export const ADS = {
  /** Live ad serving. Keep false until Google has approved the site. */
  enabled: false,
  /** Publisher id, e.g. 'ca-pub-1234567890123456'. Empty = no verification tag, ads.txt says no partners yet. */
  client: 'ca-pub-9313716944053216',
  /**
   * How the site proves ownership to AdSense, separate from serving ads. Google supports three methods: the
   * `google-adsense-account` meta tag, the ads.txt line, or the AdSense code snippet
   * (support.google.com/adsense/answer/12169212). The meta tag and ads.txt are on the site whatever this says.
   *  - 'meta' (default since 2026-12-28): no AdSense JavaScript at all while `enabled` is false. The script made 6
   *    requests to Google's ad servers and about 60 ms of main-thread work on every eligible page while showing nothing
   *    (doc 28).
   *  - 'script': only if AdSense insists on its code snippet. While ads are off the snippet then loads on the homepage
   *    only, with no ad units. Keep Auto ads OFF in the AdSense dashboard.
   * Once `enabled` is true, the script loads on eligible pages for serving ads, whatever this says.
   */
  verification: 'meta' as 'meta' | 'script',
  /**
   * 'manual': ads only in the placements below (recommended: you decide where ads go, never near a player).
   * 'auto': Google's Auto ads decide (configure formats in AdSense; keep overlays and vignettes off). The manual
   * placements then stay empty, so the two never stack up.
   */
  mode: 'manual' as 'manual' | 'auto',
  /** Slot id of each responsive display unit (AdSense > Ads > By ad unit). Empty = that placement shows nothing. */
  slots: {
    homeTop: '',
    homeMid: '',
    listing: '',
    country: '',
    city: '',
    category: '',
    cameraBelowPlayer: '',
    cameraSidebar: '',
  } as Record<string, string>,
  /** Switch single placements off without removing their slot id. */
  placements: {
    homeTop: true,
    homeMid: true,
    listing: true,
    country: true,
    city: true,
    category: true,
    cameraBelowPlayer: true,
    cameraSidebar: true,
  } as Record<string, boolean>,
  /** A camera page carries ads only if its own description and "what you can see" list have at least this many words. */
  minCameraWords: 90,
  /** A city page carries ads only if it lists at least this many cameras. */
  minCityCameras: 3,
};

/**
 * Privacy policy facts that only the owner can confirm. Nothing here is published until `confirmed` is true, so the
 * policy never states a retention period that has not actually been set (doc 29).
 *  - analyticsRetention: must match Google Analytics → Admin → Data collection and modification → Data retention.
 *  - emailRetention: how long contact emails are kept after the conversation ends.
 *  - owner: the person or business responsible for the site, exactly as it should appear. Empty = not shown.
 */
export const PRIVACY = {
  // Owner to fill in from the real settings; no value is assumed. Each sentence is published only when `confirmed` is
  // true and its own value is set.
  confirmed: false,
  analyticsRetention: '',
  emailRetention: '',
  owner: '',
};
