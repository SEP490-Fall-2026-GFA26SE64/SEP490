# FR-03.05 / FR-04.07 dashboard visualization — 2026-12-23

Stack: `compose.dev.yml` at `http://127.0.0.1:8088` (Vite dev web) with API on `127.0.0.1:18080`, Chrome, `npm run test:system:f02 -- <spec>` from `frontend`.

Environment notes:
- `MINIO_IMAGE` was pointed at a locally available MinIO tag because the public pull was denied.
- The untracked `RetiredTenantPurgeService.java` was moved aside only for the API image build and restored immediately.
- `knowledge-seed` exited with the pre-existing "Development skill inventory mismatch". The web container was started with `--no-deps`, so the organization knowledge graph and skill catalog are empty in this stack.
- No volumes were removed.

| Check | Result |
|---|---|
| `ADMIN-dashboard.spec.ts`: desktop | Passed. Admin sees the KPIs, seat gauge and subscription timeline, attention list, members-by-role donut, department × role stacked rows, account mix, invitations-per-week columns, setup completeness rings, roles and knowledge-graph panel (empty-graph state), payments and quick links. No console errors and no responses ≥ 400. Screenshot: `frontend/test-results/ADMIN-dashboard/desktop.png`. |
| `ADMIN-dashboard.spec.ts`: mobile 390 px | Passed, no horizontal overflow. Screenshot: `mobile.png`. |
| `ADMIN-dashboard.spec.ts`: Employee denied | Passed. |
| FR-04-07 isolated rankings (synthetic responses, Vietnamese) | Passed. Coverage map shows 6 skills grouped under 2 competencies. Clicking Skill 1 lists the holder linking to `/ld-manager/employees/person-1`. Clicking Skill 2 shows the below-target employee. The heatmap sorted by gap keeps only Skill 2. No horizontal overflow at 1366 × 768 or 390 × 844. Screenshots: `frontend/test-results/FR-04-07/isolated-skills.png`, `isolated-mobile.png`. |
| FR-04-07: Employee cannot read report | Passed (403 for both report endpoints). |
| FR-04-07 real report: overview | Passed. KPIs, development funnel, status donut, status-by-department and pathway-steps-by-department stacks render; "Avg. pathway progress" is absent. The competency tab recovers from a 503 via Retry. Because this organization has no recognized skills or targets, the explicit empty state is asserted instead of the map. Screenshot: `dashboard-desktop.png`. |
| FR-04-07 employee list/profile and mobile list/detail | Passed. |
| FR-04-07 setup: employee selects a target role | **Blocked.** No selectable target role exists, because of the failed knowledge seed. Next action: fix the seed fixture mismatch, then rerun. |
| FR-04-07 Lotus Digital live competency | **Not run.** The fixture environment variables were not provided. |

Changed acceptance: the old "dashboard fits 1366 × 768 without vertical scrolling" assertion was replaced by "no horizontal overflow". The approved richer layout (funnel, stacked department charts, coverage map) scrolls vertically by design.

## Manual checklist

1. Sign in as an Organization Administrator and open `http://127.0.0.1:8088/admin/dashboard`.
   - Panels enter with a staggered animation; with reduced motion enabled they appear without motion.
   - Each panel loads, errors and retries independently.
   - Seat usage, renewal period and payment totals match the Subscription page.
   - Department × role counts match User Accounts.
2. Sign in as an L&D Manager and open `/ld-manager/dashboard`.
   - Compare funnel and status counts with the Employees list filters.
   - Click a department-status segment to open the filtered list.
3. Open **Competency & skills** in an organization with a seeded catalog.
   - Click a competency to focus its skills, then click a skill.
   - Holders and below-target employees appear with links to their profiles; a person with several official levels counts once.
   - Switch to Heatmap and rank by most held, least held or below target.
4. Repeat steps 2 and 3 at 390 px width: no horizontal overflow, and the detail panel stacks below the chart.
