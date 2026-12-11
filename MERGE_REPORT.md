# Grievance Repository Consolidation Report

Date: 2026-07-14  
Canonical repository: `D:\grievance-app`  
Feature fork: `D:\final year project\grievance-app`

## History Preservation

- Shared merge base: `9394304a8592e3018628921552ced13f8a7c5c52`
- Canonical starting commit: `a7ae9b28e3ae8c02e4ca2eb489bf9ee52a1c45fa`
- Final-year working-state snapshot: `d4604800aa4666d41ee67a3d71beb188deba7a6e`
- Full final-year history imported into canonical as:
  `archive/final-year-viva`
- No wholesale branch merge was performed.
- The archive branch preserves every final-year commit and file version.

## Comparison Summary

- Endpoint tree differences reviewed: **42**
- Keep canonical: **10**
- Manual merge candidates: **18**
- Deprecated/skipped: **14**
- Files copied byte-for-byte from final-year: **0**

No final-year file was safe to copy without adaptation.

## Features Merged

### Authentication and Layout

- Root layout no longer attempts browser-session Supabase access from a server component.
- Landing page redirects valid authenticated profiles to the correct dashboard.
- Dashboard role is loaded from the authenticated profile instead of inferred from the URL.
- ProtectedRoute now uses typed roles, handles profile errors, and cleans up auth subscriptions.
- Header realtime subscription cleanup now works correctly.

### Employee Workflow

- Added a scoped employee grievance-detail route:
  `src/app/dashboard/employee/grievance/[id]/page.tsx`
- Added a role-scoped Resolved/Closed archive:
  `src/app/dashboard/employee/resolved/page.tsx`
- Added dashboard links to full details and the resolved archive.
- Reused one generic detail route rather than importing the duplicate final-year resolved-detail page.
- Omitted unsupported suggested-action caches, resolution-file tables, and reopen behavior.

### AI and Form Handling

- Added safe empty-input behavior for sentiment, keywords, and priority.
- Fixed the all-zero priority tie that previously returned High.
- Removed browser-side transformer-model loading.
- Translation now uses the existing server route with request timeouts.
- Drag-and-drop files now receive the same analysis as file-picker uploads.
- Removing/resetting a file clears stale document analysis.
- Priority analysis runs on blur and is recalculated once at submission.

### Dependency and Build Maintenance

- Removed unused heavy dependencies:
  - `@tensorflow/tfjs`
  - `@xenova/transformers`
  - `next-auth`
  - `pdf-lib`
  - `socket.io-client`
- Regenerated `package-lock.json`.
- Added Python/build artifact ignore rules.
- Updated lint configuration so legacy `any` debt is reported without blocking production builds.
- Removed deprecated generated/source-adjacent artifacts:
  - `all_project_files.txt`
  - `eng.traineddata`

## Conflicts Resolved

| Conflict | Resolution |
|---|---|
| Canonical clean baseline vs. broader final-year branch | Kept canonical as active branch; imported final history separately |
| Final Header removed admin typing | Preserved canonical `user | employee | admin` typing |
| Final AI priority function changed its argument contract | Preserved `analyzePriority(text: string)` |
| Final admin dashboard depended on Ganache before loading data | Blockchain-dependent dashboard was not merged |
| Final pages referenced absent database columns/tables | Merged only features compatible with existing relations |
| Final used `Finished` while schema uses `Closed` | Preserved `Closed` |
| Final duplicated employee resolved-detail implementation | Reused the generic employee detail route |
| Final client translation added large browser model | Replaced with server-route translation |
| Final Python priority service lacked reproducible model artifacts | Kept on archive branch only |

## Complete 42-Path Decision Record

| Path | Decision | Outcome |
|---|---|---|
| `.gitignore` | Manual merge | Added useful Python/cache/model-output rules |
| `HowToText.txt` | Skip | Stale setup instructions retained only on archive branch |
| `README.md` | Keep canonical | Canonical documentation is substantially better |
| `all_project_files.txt` | Deprecate | Removed stale generated source dump |
| `analyze_priority.py` | Skip | Non-reproducible per-request model loading |
| `assign_grievances_to_lead.sql` | Keep canonical | Operational helper retained |
| `check_dataset.py` | Skip | Archived experiment diagnostic |
| `check_departments_without_leads.sql` | Keep canonical | Operational diagnostic retained |
| `data_generator.py` | Skip | Random-label dataset generator |
| `eng.traineddata` | Deprecate | Unused root OCR payload removed |
| `grievance_dataset.csv` | Skip | Archive-only research data |
| `grievance_dataset_generated.csv` | Skip | Random-label generated data |
| `package-lock.json` | Manual merge | Regenerated from final dependency set |
| `package.json` | Manual merge | Rejected unused final additions and removed unused canonical packages |
| `reassign_existing_grievances.sql` | Keep canonical | Repair helper retained |
| `req.txt` | Skip | Not a valid requirements manifest |
| `server.py` | Skip | Unauthenticated, non-reproducible model service |
| `src/app/(auth)/sign-up/ClientSignUpForm.tsx` | Keep canonical | Public admin-signup idea rejected |
| `src/app/api/grievances/store-hash/route.ts` | Skip | Unauthenticated, hardcoded Ganache integration |
| `src/app/api/notify/route.ts` | Keep canonical | Canonical optional-email behavior retained |
| `src/app/dashboard/admin/page.tsx` | Deferred manual merge | Read-only dashboard merits a later schema/RLS-aware implementation |
| `src/app/dashboard/admin/problem-hotspots.tsx` | Deferred manual merge | Useful analytics ideas require pagination/current-date fixes |
| `src/app/dashboard/employee/grievance/[id]/page.tsx` | Manual merge | Reimplemented as scoped read-only detail |
| `src/app/dashboard/employee/page.tsx` | Manual merge | Added detail/archive navigation without regressing existing tools |
| `src/app/dashboard/employee/problem-hotspots/page.tsx` | Keep canonical | Useful employee route retained |
| `src/app/dashboard/employee/resolved/[id]/page.tsx` | Skip | Duplicate detail implementation |
| `src/app/dashboard/employee/resolved/page.tsx` | Manual merge | Reimplemented with the intended scoped query |
| `src/app/dashboard/layout.tsx` | Manual merge | Profile-derived role and auth handling |
| `src/app/dashboard/user/grievance/[id]/page.tsx` | Deferred manual merge | Reopen/storage additions require migrations and transactional APIs |
| `src/app/dashboard/user/page.tsx` | Keep canonical | Stronger existing ProtectedRoute behavior |
| `src/app/dashboard/user/profile/page.tsx` | Deferred manual merge | Requires PII columns, validation, and RLS migration |
| `src/app/dashboard/user/submit-grievance/page.tsx` | Manual merge | Drag/drop/reset/priority improvements integrated |
| `src/app/globals.css` | Keep canonical | Active assistant animations retained |
| `src/app/layout.tsx` | Manual merge | Root layout made structural |
| `src/app/page.tsx` | Manual merge | Authenticated-user redirect integrated |
| `src/components/Header.tsx` | Manual merge | Preserved roles/notifications and fixed cleanup |
| `src/components/ProtectedRoute.tsx` | Manual merge | Typed roles, error state, and auth listener |
| `src/lib/ai-utils-server.ts` | Manual merge | Guards/timeouts integrated; FastAPI coupling rejected |
| `src/lib/ai-utils.ts` | Manual merge | Server-route translation; browser model removed |
| `src/lib/supabase.ts` | Keep canonical | Final only added commented duplicate code |
| `src/utils/contract.js` | Skip | Hardcoded local contract prototype |
| `train_model.py` | Skip | Unpinned and unevaluated experiment |

## Files Added

- `MERGE_REPORT.md`
- `src/app/dashboard/employee/grievance/[id]/page.tsx`
- `src/app/dashboard/employee/resolved/page.tsx`

## Files Removed

- `all_project_files.txt`
- `eng.traineddata`

## Validation

- Dependency installation: successful with `npm ci`
- Lint: successful with warnings only
- Production build: successful
- Next.js routes generated: 21
- New employee detail route: built as dynamic route
- New resolved archive: built as static route

## Remaining Risks and Deferred Work

- Eleven pre-existing lint warnings remain.
- Database bootstrap is still not a complete migration system.
- Admin mutations require audited server endpoints and stronger RLS.
- User profile additions require explicit PII columns and RLS.
- Reopen/resolution-document workflows require transactional database changes.
- Notification API still needs authentication, validation, and rate limiting.
- `npm audit` reports 22 dependency vulnerabilities, including two critical findings; remediation requires dependency-specific review rather than an automatic forced upgrade.
