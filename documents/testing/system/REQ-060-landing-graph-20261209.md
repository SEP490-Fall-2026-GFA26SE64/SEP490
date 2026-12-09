# REQ-060 public knowledge graph — 2026-12-09

Local Windows/Chrome verification at `http://127.0.0.1:28190/`. This graph replaces the atlas; the [earlier run](./REQ-060-landing-atlas-20261209.md) describes the previous UI.

| Check | Result |
| --- | --- |
| Question and answer | Passed. The lesson question highlighted requires/develops/assesses; the role question only requires; the evidence question only confirms. Switching with the keyboard exposed the follow-up assessment explanation. |
| Stable graph and mobile layout | Passed. In Vietnamese the graph top stayed unchanged across all three questions at 320, 390 and 1440px with no horizontal overflow. The desktop browser test also checks position in English. |
| Accessibility and palette | Passed scoped checks. Reduced motion disabled line drawing; the active stroke and primary action matched the existing theme tokens in light and dark. Skip link, FAQ and menu keyboard checks passed. |
| Existing guest entry | Passed with signed-out fixture. Registration, resume, sign-in and landing aliases resolved as expected. No real registration or backend transactions were tested. |
| Build and component checks | Five guest component tests passed. Focused oxlint and TypeScript/Vite production build passed. |

From `frontend`, run `npm test -- src/features/guest/GuestLandingPage.test.tsx`, `npm run build`, and, with `SYSTEM_TEST_BASE_URL` pointing at the local frontend and `LANDING_SIGNED_OUT_FIXTURE=1`, `npx playwright test --config=playwright.system.config.ts REQ-060-landing`. All four browser scenarios passed. The fixture only models signed-out current-session checks. No independent design-gate or production performance result is asserted for this revision.

To review manually, open `/`, compare the connections for each question without scrolling, then switch to Vietnamese and repeat on a narrow phone. Enable reduced motion: the same answers should remain legible without waiting for any animation.

Footer follow-up (same date and fixture): the production build, five component tests and five Playwright scenarios passed. The added scenario checks both labeled navigation groups, all six destinations, stacking at 320px with no horizontal overflow, and navigation from the footer back to the graph.
