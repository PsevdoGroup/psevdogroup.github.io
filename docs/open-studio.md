# Open Studio / concept 01

New direction after owner feedback on Beyond Digital RC1. The studio can encompass any digital project, not just mods and apps.

- Original brand asset and original lime Psevdo / violet Group color order restored.
- No replacement mark, no angular custom display face, no decorative aperture. Neutral typography for this first composition, not a final type choice.
- Large editorial masthead, light asymmetric published-project exhibition, dark development section and news timeline. Existing destinations and project facts retained; no invented future releases.
- This commit changes the two homepages only. Inner pages remain the current main version; their redesign is a separate task.
- Existing native menu, reduced motion, semantic headings, browser navigation. New geometry checks replace legacy home-specific selectors in this experimental branch. Legacy test file preserved.
- Original main and Beyond Digital RC1 left intact. No deployment. Visual approval and new browser checks required.

## Concept 02
- Concept 01 passed 414 assertions across Chromium, Firefox and WebKit. Actual Chromium captures reviewed at 1440 and 320 px.
- Addressed excess mobile header space and the narrow development heading.
- Replaced twin project tiles with a wide landscape feature for FreeRide and an alternating editorial app spread for Neposeda. Uses existing illustration and real app icon; no fabricated screenshots.
- Added a native three-part contents index, softer masthead weight and stronger editorial hierarchy.
- No new brand mark. Original logo and color order preserved.
- New layout checks and visual review required. Inner pages still unchanged; this iteration focuses on home art direction before expanding.

## Concept 03 — restart from the actual brand and content

Owner feedback: no speculative statements about future directions; no recurring arrow decorations; no square project cards. Preserve original logo and lime/violet palette. Do not redesign the logo without approval.

- Replaced the homepage stylesheet rather than layering another restyle. Compact masthead with only the existing positioning, an edge-to-edge forest scene, a distinct pale-green app section, two unboxed development presentations, and plain news typography.
- All existing homepage anchor destinations retained. No invented future releases. Original logo asset, title metadata, and current project facts unchanged.
- Removed arrow decorations from homepage controls. Inner page redesign remains a separate task.
- Concept 02 CI failed due to a duplicate locator in the test after adding section navigation; corrected the locator and added checks for full-bleed sections, original logo, arrow-free links, and responsive bounds.
- New CI and visual review required. No deployment.

## Concept 04 — inner pages

- Rebuilt all ten inner RU/EN pages with one new independent stylesheet. Removed old presentation CSS and unused About visual script. Kept functional menu, catalog tabs and gallery.
- Mods: large artwork and editorial details, development projects unboxed. Apps and Neposeda: matching pale-green product presentation, feature lists without card frames.
- News: editorial date and article columns. About: existing logo without the decorative orbit; support actions and original information preserved.
- Removed arrow decorations from links. All original anchor destinations are identical in order. Original logo files, project facts, redirects and privacy pages unchanged.
- Added browser coverage for all ten pages at 320, 375, 721 and 1440 widths, checking clipped text, resource errors, branding, tab navigation and deep links.
- Concept 03 CI still pending at start of this iteration; new checks and visual inspection required. No deployment.

## Concept 05 — editorial refinement and motion

- Concept 03 CI passed. Concept 04 stopped at a news geometry assertion on the intentionally clipped screen-reader-only heading; revised the visible-text audit to exclude hidden utility headings and report exact failing text bounds. New CI must confirm that this was the only failure.
- Reviewed the available Concept 04 Chromium captures of the home, mods, development and app pages (the failed run did not reach later routes). Fixed footer grid-area placement and tightened typography and product scale.
- Removed remaining ornamental orbit from the home app art. Project names in development act as links, with understated color on hover. No arrow decorations or new symbols.
- Progressive scroll-linked motion of existing forest artwork and app icon on supporting desktop engines; static on unsupported browsers, small screens and reduced-motion devices. No third-party runtime.
- Original identity, facts, destinations and public release status preserved. No deployment.

## Concept 06 — reference-led product explanation
- Concept 05 passed all three browser engines.
- Revisited https://i-shpak.ru/practica_event (expressive split headings), https://premixology.ru/ (interactive choices that serve actual product content), https://www.seesaw.website/websites/deeo (contrasting editorial and neutral typography), plus Rebrand Gallery typography and the Shopify design article. These are design principles, not copied layouts or code. Textual source access does not establish exact animation timings or original CSS.
- Added a lightweight interactive FreeRide explainer using its three already documented capabilities. Original schematic SVG clearly labeled as conceptual; no gameplay footage or fake interface. Buttons show actual explanations, finite motion, keyboard and reduced-motion behavior, static no-JS fallback.
- Used the real count of 110 ideas as an editorial numeral in the Neposeda composition, paired with the existing app icon. No invented metric, new brand mark, arrow or card frame.
- Preserved original logo and brand colors; no speculative offerings.
- Added interaction checks; new screenshot and CI review required. No deployment.

## Concept 07 — content-independent visual design
- Concept 06 passed 1,416 browser assertions across three engines.
- Owner feedback: activity count will change as the app grows. Removed the decorative 110 and fixed quantity from six Neposeda-related RU/EN pages, including SEO descriptions. Replaced with truthful count-independent wording and a soft organic field around the original app icon.
- Removed manually entered catalogue tab totals. Existing project status and links retained.
- Centralized current website-listed version, platform and game compatibility strings in data/project-info.json; static HTML retains useful values without JavaScript. Run node tools/sync-project-info.cjs after changing these values; CI rejects stale values. No automated connection to the app database or release store exists, so source metadata must still be maintained manually.
- News dates and statuses are not yet generated by this helper; no invented new release data.
- Added regression checks for the absence of the retired count-dependent graphic and stale copy. No deployment.

## Concept 08 — product art direction
- Concept 07 passed 1,734 assertions and static synchronization of 18 project fact bindings. Reviewed seven desktop and seven mobile RU captures. The home/app catalogue/app detail presentations were too visually similar and overly dependent on an isolated square icon.
- Created a lightweight original decorative landscape SVG for Neposeda, with organic topography and an abstract path; not a geographic map, product screenshot or new brand mark. The original icon file is unchanged, with a rounded presentation mask and consistent optical depth.
- Product-only serif typography creates contrast with the studio's neutral sans-serif identity. Each of the three product placements crops the artwork according to its layout. Existing app functionality is summarized on the home page without a numerical count.
- Development titles remain the links; duplicate "About the project" controls removed from the visual and accessibility tree. No arrows or new offerings. Original brand assets and all link destinations retained.
- New resource and layout checks require confirmation. No deployment.

## Concept 09 — original identity and editorial index

- Concept 08 passed 1,914 assertions (638 per browser) and verified the static project facts. Reviewed actual Russian desktop and mobile captures of the main page and six inner compositions.
- Rebuilt the home masthead as an asymmetric composition around the unmodified original PG image and the existing lime/violet wordmark. No substitute symbol, speculative slogan or catalogue metric.
- Development projects now use open editorial title/description rows; layout remains independent of how many projects are added. No decorative arrows.
- Replaced the mobile menu chevron with a conventional two-line menu/close symbol and removed its card-like background.
- Refined existing native content transitions for supporting browsers; ordinary navigation and reduced motion remain intact. Added navigation and masthead regression checks. New CI and visual assessment still required. No deployment.

## Concept 10 — content-first app detail and local review
- Concept 09 passed 2,016 assertions (672 per browser), with all 18 static project facts synchronized. Actual Russian desktop and mobile captures assembled for visual review.
- App detail: distinct editorial feature spread with a larger catalogue introduction and a separate privacy/support composition. No new app capability or numerical metric.
- Empty screenshot section hidden until an actual valid gallery asset loads. Existing RuStore destination remains visible in the product information area. Gallery captions are keyed to the original filename, not array order, duplicates/invalid names are ignored, broken images do not expose an empty section. Browser checks cover empty and synthetic success/failure states.
- Corrected a Russian copy error from the count-removal iteration.
- Added a loopback-only local preview package, built from the exact branch revision with all 12 routes and supporting assets. Python 3.8+ required. No deployment.
- Original logo/palette and all existing link destinations preserved. New CI and visual assessment still required.

## Concept 11 — navigation and flexible editorial feature layout
- Concept 10 passed 2,106 assertions (702 per browser), with local preview artifact available. Reviewed actual RU desktop captures, including the awkward split of the Features heading.
- Reworked the Neposeda feature spread into an unrestricted heading, one lead feature and an independently flowing list. Removed fixed positional rules and added a regression check using a synthetic extra feature.
- Moved existing home section links into a native sticky chapter navigation strip. Active location reflects scroll position, with a restrained underline; ordinary anchors and no-JS navigation remain functional. No scroll interception, no decorative arrows or continuous animation.
- Original project facts and identity retained. CI and updated local preview still require verification. No deployment.

## Concept 12 — a continuous FreeRide landscape
- Concept 11 passed 2,160 assertions (720 per browser), with local preview available.
- Replaced the grid schematic with an original layered SVG landscape, retaining the existing forest hero and explicit conceptual illustration label. All three feature choices show the same documented capabilities, with no numerical claims, invented gameplay footage or arrows.
- Integrated the two dark sections visually; improved feature selection emphasis and matched the uphill color with the cable.
- Carrier now follows the exact SVG cable path in finite motion, reverse mode travels uphill, reduced motion and tab visibility stop animation. Added tests for exact end position, direction and reduced-motion interruption. No new runtime dependency.
- Original identity, destinations and project facts unchanged. New CI and visual assessment still required. No deployment.

## Concept 13 — consistent editorial information pages
- Concept 12 passed 2,190 assertions (730 per browser). Reviewed actual Chromium desktop captures of seven Russian page compositions and inspected the About and News pages at larger scale.
- Unified the development catalogue with the home editorial rows; existing descriptions and release status remain factual, and direct project anchors receive a subtle target accent.
- Improved the news typography and support layout. Neposeda support uses its existing product palette; native details now has a plus/minus indicator instead of a disclosure triangle.
- The original raster brand file is unmodified. Feathered only its presentation edges in the large hero and About placements to soften the square background.
- Removed unused hidden decorative support markup. All links preserved. Added browser checks for editorial bounds and keyboard disclosure. New CI and visual assessment still required. No deployment.

## Independent design alternative — Index
Owner feedback after Concept 13: previous redesign still feels like the old site. Separate branch, not an incremental home CSS layer. Replaced both home documents and the home stylesheet completely. Compact original brand rail, paper-colored editorial project index, selectable individual product exhibition, development and news in a shared lower composition. Removed duplicated chapter menu, oversized brand hero, continuous project strips. The previous FreeRide explainer is now in the published mods catalogue, not deleted. All external destinations and current project facts retained. Home prototype only: inner pages remain Concept 13 for comparison; they are not yet a unified Index design. The new browser suite tests the new structure and inner route smoke checks. No deployment.

## Index 02 — common editorial shell
- Index 01 passed 1,038 assertions across three engines.
- Replaced all ten inner-page shells and presentation styles with the same original-logo rail and light paper canvas. No Open Studio CSS loaded on the 12 principal pages.
- Individual layouts for the mod catalogue, development list, app catalogue, product detail, news and support. Existing feature explainer, catalog tabs, gallery loader and links preserved. Removed redundant large About logo; the original mark remains in the persistent rail.
- Expanded inner browser coverage to six widths per language, shell and keyboard checks, and actual screenshot capture. Local preview includes the new stylesheet. New CI and visual assessment still required. No deployment.

## Index 03 — immersive product exhibition
- Index 02 passed 1,998 assertions. Actual Russian desktop screenshots showed a coherent but overly plain editorial catalogue.
- The whole home exhibition now changes atmosphere with the selected project: deep forest green for FreeRide, pale meadow for Neposeda. The titles are integrated into their visual scenes, without the previous arch frame. The original brand colors form a restrained rail edge, not another symbol. No new claims or artificial catalogue counts.
- Native no-JS anchors still show both projects, and history preserves selection. Reduced motion retains static scenes.
- Added assertions for actual selected background, title bounds, and selection state. Screenshot captures now start at the clean route, rather than after a tab/keyboard test, and include development separately.
- New CI and visual review pending. No deployment.

## Index 04 — project as an editorial stage
- Index 03 passed 2,268 assertions. Actual Chromium captures show that the directory repeats the product name at large scale and the right-hand image still resembles an ordinary thumbnail.
- Rebuilt both home compositions: compact horizontal project selector, one spacious integrated scene with title, explanation and actions, no separate framed image column. The original logo remains the only studio mark.
- Created an original screenprint-inspired vector landscape for the FreeRide exhibition, with an explicit conceptual illustration label. Neposeda retains its real app icon and earlier decorative landscape. Neither illustration represents actual gameplay/app screenshots. No new claims or counts.
- Added layout checks for the integrated stage and new asset. Existing inner-page layouts stay unchanged in this iteration. New browser and visual review required. No deployment.

## Index 05 — editorial studies and product continuity
- Index 04 passed all three browser engines. Downloaded and inspected actual Russian home screenshots. Local Chromium preview was blocked by the container browser policy; used the CI screenshots instead.
- Added two original abstract editorial studies for the existing development projects: contour/path artwork for Navigator and layered geometry for Unlimited Inventory. They are decorative illustrations, not screenshots, map data, features or new project logos. Applied consistently on home and development catalogue; no fictitious claims or fixed counts.
- Integrated the FreeRide catalogue presentation with the new home landscape, removed the duplicated decorative title and joined its explainer to the same visual surface.
- Refined news typography using contrasting serif article titles and increased desktop navigation legibility. Original logo file and palette preserved.
- New browser assertions for both studies and development geometry. No deployment; Index 05 still needs CI and visual assessment.

## Index 06 — responsive integrity and native continuity
- Index 05 local package built successfully, but the browser suite detected horizontal overflow after switching to the development catalogue in Chromium and Firefox. Do not treat Index 05 as fully verified.
- Constrained the decorative studies to their grid track and removed the 180px minimum height that can transfer an oversized minimum width via aspect ratio. Added detailed per-width diagnostics for actual development bounds. This is a proposed fix until CI confirms it.
- Replaced the remaining arch-style study cropping with open fades; refined the exhibition typography and selected state. Native cross-document content transitions are progressive enhancement only, with static reduced-motion fallback and ordinary browser history.
- Preserved the selected home project across RU/EN language changes. Added language-switch regression checks.
- No new offerings, fixed counts, replacement brand mark or external runtime. No deployment.

## Index 07 — studio identity instead of a product-dominated homepage
- Index 06 passed 2,544 assertions, with 18 fact bindings synchronized. Actual Russian desktop capture reviewed; PsevdoGroup visually receded behind the selected product.
- Replaced the generic Projects header with a compact brand masthead, using the existing lime/violet text colors, not an invented logo or full-height welcome screen. Project heading and real descriptor remain. The original logo remains in the rail; narrow layouts avoid a duplicate wordmark.
- Rebuilt the About introduction as a dark brand portrait beside the factual description, with the original unmodified brand.webp. Added a consistent lime/violet divider. No future offerings, speculative slogans, numbers or decorative arrows.
- Browser assertions cover wordmark color and bounds, narrow fallback, original asset and About portrait. New CI and visual assessment required. No deployment.

## Index 08 — open editorial studies
- Reviewed the actual Index 07 Chromium Russian desktop home capture; the masthead restores the brand, but the development area still appears as a thumbnail list. Chromium passed 896 assertions; remaining Index 07 engine results were pending at the initial review.
- Replaced the lower two-column thumbnail list with full-width illustrated development spreads and a separate editorial news composition. Existing illustrations, titles, facts and destinations retained. No new artwork claim, arrows, fixed counts or substitute logo.
- Added keyboard project selection using Left/Right/Home/End while keeping native links, browser history and no-JS fallback.
- Added checks for editorial bounds and keyboard focus. New CI and visual assessment required. No deployment.

## Index 09 — typographic rhythm and asymmetric editorial spread
- Index 08 passed 2,760 assertions, 920 in each engine. Actual Chromium RU desktop capture reviewed: the development area remained two nearly identical horizontal strips.
- Changed development presentation to an open staggered editorial spread, with distinct image/title order for the actual two projects. Organic image masks remove the rectangular thumbnail appearance. Additional projects flow through the grid rather than depending on a fixed item count.
- Introduced a consistent serif hierarchy for editorial section headings and inner-page introductions, leaving the original logo and colored brand name unchanged. Uses local system typefaces, not a bespoke font or a new identity mark.
- Added layout and synthetic additional-project regression checks. New CI and visual assessment still required. No deployment.
