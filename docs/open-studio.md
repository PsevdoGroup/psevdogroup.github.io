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
