# Final validation results

- Clean original source supplied by user used as starting point, not the earlier single-camera update.
- Built using installed lockfile dependencies (Node 24).
- Full npm run build passed: 1,245 pages, 103,916 internal links, 1,243 unique canonical sitemap URLs, 2 intentionally noindex pages.
- New automated SEO assertions passed: 753 unique camera page titles and descriptions, title <=60 and meta <=155 for camera pages, one H1 per page, source disclosure, FAQ and video markup protections, genuine guide routes and sitemap inclusion.
- Page keyword CSV covers all 1,245 rendered HTML pages. Keyword volume is not measured.
- 753 listings in 43 represented countries, 735 verified. All IDs, source links, coordinates, verification and availability records remain unchanged. Changes by database field: {'name': 2, 'contentUpdatedAt': 735, 'description': 15}.
- Baked page sizes (uncompressed, not network throughput): homepage 320,483 bytes; camera pages 56,120–74,706 bytes. Production build also passes the repository's HTML budget and image alt checks. Actual Lighthouse/Core Web Vitals and live camera playback were not measured.
- Camera pages loading the AdSense verification library with the stricter policy: 52. No live ads are enabled.
- Existing historical Search Console report validation passed for 34 rows / 19 paths. No live Search Console inspection or new ranking result was performed.

## Run
npm ci
npm run build
npm run test:seo-editorial

Optional: regenerate the keyword CSV after a build using python3 scripts/export-seo-keywords.py. Keep all output paths stable.

This package contains updated source, not generated dist or node_modules. Read START-HERE.md first.
