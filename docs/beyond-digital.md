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
