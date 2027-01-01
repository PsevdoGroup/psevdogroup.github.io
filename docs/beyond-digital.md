# Beyond Digital / concept 02

Design choices:
- Display lettering: original geometric vector glyphs for PSEVDO and GROUP; not a full font. The actual H1 text remains unchanged; high-contrast and print modes use normal text.
- Aperture: two opposing folded bands, counter-moving on pointer input; finite entrance animation. No additional runtime or continuous animation.
- Navigator: topographic contours, compass and directional motion.
- Unlimited Inventory: isometric volume and infinity loop.
- The development section is a compact editorial list. Existing project destinations and product status are unchanged.
- Reduced motion remains respected. Existing native anchor navigation and keyboard focus are preserved.

Verification: existing three-browser workflow; visual checks are still required. Scope: RU/EN homepages only. No live deployment.

## Concept 03 — product stories and closing signature

- FreeRide: directional route overlay, two-way signal motion, and short feature list; the landscape remains labeled concept illustration.
- Neposeda: route illustration and actual app icon; feature list repeats existing product information, not invented claims.
- Chapter seam: geometric visual transition without scroll hijacking.
- Footer: custom folded mark, readable links, and native back-to-top anchor.
- New responsive assertions cover both languages, product stories, art label bounds, footer link bounds, and the brand assets.
- No new third-party dependencies. No changes to product destinations or other pages.

## Concept 04 — shared studio shell

- Concept 03 browser tests passed Chromium and Firefox, but WebKit reported an art-label overflow at 320px. Captions are now in-flow, explicitly aligned in their visual grid cell; the image and overlay share that cell.
- Consistent header, footer, editorial section markers and catalogue typography in RU/EN.
- Game mods catalogue retains the native tabs, keyboard behavior and deep links; both development products reuse their visual motifs.
- App and news catalogues and About/support receive the shared visual identity. Neposeda retains its separate green product language while receiving the studio shell.
- Legacy redirects and privacy pages are untouched.
- Added responsive cross-browser assertions for five inner page families in both languages and four viewport widths (40 cases per engine), including catalogue keyboard and hash navigation.
- All existing href sequences checked; only native back-to-top anchors and stylesheet references added.
- No live deployment; new browser runs required.

## Concept 05 — optical field and kinetic lettering

- Concept 04 passed the three-engine CI matrix.
- The hero uses a transparent WebGL 1 fragment-shader overlay with signed-distance edge highlights, violet/lime light, a soft optical field and pointer-responsive specular accents. The folded SVG remains the underlying object: this is an artistic optical approximation, not physical ray tracing or actual refraction.
- No external libraries or network assets. Render target capped at 300,000 pixels; animation settles after a short introduction, wakes on pointer or resize, stops when offscreen or hidden.
- Context loss and unsupported WebGL leave the SVG visible; reduced motion skips GPU animation.
- Two-stage geometric typography reveal with accessibility fallbacks.
- CI tests check fallback in both languages and GPU draw/idle behavior when a real context is available; fallback-only engines must be reported honestly.
- No live deployment.

## Concept 06 — screenshot review and cross-document polish

- Concept 05: Chromium and WebKit rendered the WebGL effect in both languages; Firefox CI used the SVG fallback. 2,505 successful assertions in the inspected matrix.
- Downloaded and visually inspected real Chromium captures of the Russian home at 320 and 1440 widths, optical hero, and inner-page contact sheet. Removed the visually redundant legacy logo inside the hero and About graphic (header logo retained). Stacked the wordmark on the smallest screens for legibility.
- Added separate vector illustrations for mods, apps and news, with restrained mobile treatment.
- Native cross-document view-transition CSS opt-in in browsers that implement it; reduced motion opts out. No JS navigation interception. Unsupported browsers retain ordinary page navigation.
- Improved catalogue screenshot capture to show both tabs from the top, rather than a scrolled sticky-header view.
- New navigation regression scenarios. Concept 06 captures and actual transition rendering remain to be verified.

## Concept 07 — original display type

- Created PG Aperture Display, a reproducible original geometric TrueType display face: 76 glyphs including .notdef, uppercase Latin/Cyrillic, digits, a small punctuation set and space.
- Shared chamfered stroke geometry; no imported font or third-party assets. Generator committed in tools/build-pg-display.cjs.
- Applied only to short editorial headings and technical labels, with Unicode fallback for uncovered characters. Body copy and product text stay in their existing readable faces. Not a complete type family: no lowercase, italics or additional weights yet.
- Added real FontFaceSet load and narrow viewport heading checks for both languages. Font loading and actual rendering remain subject to browser CI and visual review.
- Refined button highlight and footer microinteraction; reduced motion retains static controls.

## Concept 08 — catalogue polish and reliability

- Reviewed Concept 06 Chromium contact sheet across home and five inner-page families; the corrected Concept 07 font passed Chromium, Firefox and WebKit CI.
- Asymmetric editorial layout for development projects, distinct topographic and diagonal surface patterns, catalogue indexes, and larger original graphics.
- News timeline edge and numbered Neposeda feature sections reuse existing information. No new release or project claims.
- Consistent keyboard focus outlines and heading bounds. Body copy remains in the existing system face.
- Added real WebGL context loss/restore regression for Chromium where the extension is available. If unavailable, logs identify the skipped branch. Unexpected draw exceptions degrade to SVG.
- New results and visual captures remain to be checked. No live deployment.

## Concept 09 — pre-release visual audit

- Concept 08 passed 2,711 assertions in the inspected matrix, including actual Chromium WebGL context loss and restore.
- Reviewed desktop and narrow mobile screenshots. The catalogue had clipped inner content at 320px despite passing document overflow checks. Explicit minmax grid and intrinsic-size corrections, wrapping action controls and child-bound assertions address this.
- Display typography is now shared by the home projects and About/support headings; technical labels have a minimum size.
- Added a local resource/anchor audit for the 12 studio routes, duplicate ID assertions and a Chromium forced-colors test. External URLs are deliberately not fetched.
- Added correct TTF MIME type to the local CI server.
- New CI and visual captures remain required before release. Main unchanged.

## Release Candidate 1

- Concept 09 passed 2,997 assertions in the inspected three-engine matrix, including 31 distinct local resources per engine, internal anchors and mobile child bounds.
- Reviewed 39 Chromium captures, including 320px and 1440px Russian page compositions and forced-colors. The previously visible catalogue clipping is no longer present in the reviewed screenshots.
- Removed the duplicate home footer CSS; shared shell owns the footer. Reused the existing named content/header native view transitions instead of overlapping root transitions. Tightened narrow catalogue tabs.
- Added per-route decoded resource size reports and explicit upper budgets for CSS, JS and fonts. These are size checks, not synthetic performance scores or real-device benchmarks.
- RC1 remains a draft until its exact commit passes CI and final visual review. Firefox CI used the SVG fallback; external destinations and physical-device Safari have not been independently verified.
- Release: merge only after approval and passing checks. Rollback: revert the merge commit or redeploy the previous main revision; do not force-push shared history.
