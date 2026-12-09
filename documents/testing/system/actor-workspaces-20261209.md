# Actor workspace presentation — 2026-12-09

Local run on Windows, Chrome, Vite at `http://127.0.0.1:28189`. This is a presentation-only change across existing functions, not a new product requirement.

| Check | Result | Observation |
| --- | --- | --- |
| AC1: role navigation | Passed (browser fixtures) | Actual routes opened via sidebar: Employee 4, Expert 7, L&D 8, organization administrator 5, platform administrator 7. The selected link retained `aria-current="page"`. |
| AC2: reflow | Passed (browser fixtures) | All 31 destinations checked at 375, 768 and 1440 CSS pixels. Before the changes, RQ1 reached 449px at 375px; RQ3 reached 689px at 375px and 800px at 768px. Final fixture pages fit all three widths (1px rounding tolerance). |
| AC2–3: interaction | Passed (browser fixtures) | Mobile menu focuses the current route; Escape dismisses it and restores toggle focus. Tested English and Vietnamese; 375px test emulates reduced motion and verifies zero link transition duration. No uncaught page errors in the matrix. |
| AC4: regression/build | Passed | 7 workspace/lesson component tests passed. TypeScript + Vite production build passed. |
| Populated, authenticated backend flow | Blocked | Local registration-test API on port 18081 was offline, with no configured role test sessions. Browser checks isolate the identity and entitlement endpoints and intentionally return service errors for other API data; they do not prove successful backend integrations or production readiness. |

From `frontend`, run `npm test -- src/shared/layouts/WorkspaceLayout.test.tsx`, `npm run build`, and, with `SYSTEM_TEST_BASE_URL` pointing to the local frontend, `npx playwright test --config=playwright.system.config.ts actor-workspaces`. The [browser spec](../../../frontend/system-tests/actor-workspaces.spec.ts) writes per-role desktop/tablet/phone and expanded-menu screenshots to the runner output directory.

**Manual follow-up with the seeded stack:** sign in with one authorized account per role, open each sidebar destination, compare its populated content and existing actions with the original workflow, and toggle language and navigation width. Verify that long labels wrap, tables scroll locally, the active item stays identifiable, and no new console or network failures occur. Verify the tenant URL and wrong-role denial with the real identity service. No writes or payment operations are necessary.
