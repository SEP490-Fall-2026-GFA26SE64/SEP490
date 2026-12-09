# REQ-060 public entry: interactive skill atlas, 2026-12-09

Local Windows/Chrome run. This checks the guest presentation and navigation, not onboarding transactions or the accuracy of real employee data.

| Check | Result | Observation |
| --- | --- | --- |
| Component tests, production build and focused lint | Passed | Five guest tests passed; the TypeScript/Vite build and focused oxlint completed successfully. |
| Browser acceptance | Passed with signed-out fixture | Four [Playwright scenarios](../../../frontend/system-tests/REQ-060-landing.spec.ts) covered the landing aliases, registration/resume/login destinations, EN/VI, keyboard entry, FAQ, mobile menu and initial CTA visibility. |
| Story and camera | Passed locally | Scroll and chapter controls navigated forward and back. Drag and orbit buttons changed the view; reset restored the chapter angle. Keyboard node inspection exposed the skill detail. Switching from chapter 4 to chapter 2 during travel settled on the gap and its intended angle. A vertical touch swipe starting over the atlas scrolled the document. |
| Palette and reduced motion | Passed locally | In both light and dark mode the rendered route stroke matched `primary` and the registration button matched `primary-hover`. Reduced motion exposed all four chapters in document flow without route drawing or heading movement. |
| Responsive layout | Passed locally | At widths 320, 390, 768, 900, 1024 and 1440 there was no horizontal page overflow. At 390x844, 1024x768 and 1440x820 the first registration button was fully inside the viewport in Vietnamese. |
| Design checker | Open, not passed | Final run on the landing URL: `GATE: OPEN 31 (rounds used up)`; no waivers. Findings cover the pinned story and section heights, heading/copy hierarchy, CTA/visual expectations for the FAQ and onboarding, grid/container alignment, shared focus rules, the non-kit animation and SVG group bounds at 320px. The rendered page did not scroll horizontally; the painted labels, grid paths and contour paths were inside 320px in a separate check. An earlier run on the built HTML file resolved to the workspace-access screen and is not landing evidence. |
| Performance checker | Mixed | On a local Vite **production preview**, total transfer was 405.8 KiB. Layout shift was 0.004 at 1440px and 0.000 at 390px. Parsed JS across the application chunks loaded on this route was 962.1 KiB, above the checker's budget on both widths. These are local measurements, not field performance. |
| Live backend | Not verified | The backend was unavailable. The opt-in fixture returns 401 only for current registration/workspace-session checks. No registration was submitted, account created or payment attempted. |

From `frontend`, run `npm test -- src/features/guest/GuestLandingPage.test.tsx` and `npm run build`. With the local frontend running, set `SYSTEM_TEST_BASE_URL` to its origin, set `LANDING_SIGNED_OUT_FIXTURE=1` for the isolated signed-out run, then run `npx playwright test --config=playwright.system.config.ts REQ-060-landing`. The suite writes screenshots to its output directory. With a seeded backend, omit the fixture flag to verify real guest entry.
