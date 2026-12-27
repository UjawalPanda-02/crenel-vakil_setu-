# Vakil Setu frontend delivery plan

All three frontend milestones are implemented. Cross-browser verification is still pending. This checklist covers the frontend portion of the [product blueprint](vakil-setu-blueprint.md). Each milestone includes its own testing and regression checks for earlier work.

## 1. Design system and public website

- [x] Set up Next.js, strict TypeScript, shared styles, linting, component tests and Playwright in CI.
- [x] Define responsive typography, Telugu fonts, colour contrast, spacing, focus, buttons, forms, dialogs and reduced-motion transitions.
- [x] Build home, workflow, privacy, pilot request, sign-in, invitation and MFA screens. Include responsive navigation, footer and missing-page recovery.
- [x] Validate form inputs locally. Explain unavailable services before users enter credentials. Keep submissions disabled until connected. Use approved claims and assets only.

**Acceptance walkthrough** — From a phone and a desktop, navigate from home to the workflow and pilot form, correct an invalid field using only the keyboard, and reach sign-in. Verify every link, visible focus, reduced motion and absence of unintended network submissions.

**Verification record** — Clean npm install, lint, strict type check and production build passed. All 12 Playwright checks passed on system Chromium 156, including route and automated accessibility checks at 360, 768 and 1440 px, plus 200% CSS zoom. See the [desktop](design/home-desktop.jpg) and [mobile](design/home-mobile.jpg) captures. Firefox and WebKit remain unverified because both Playwright download hosts returned HTTP 403. The CI workflow includes those engines. Automated checks alone do not certify WCAG conformance.

## 2. Lawyer workspace and case files

- [x] Build the dashboard, matter list, search and filters, matter creation form, overview, activity history, team settings and access controls. Define typed data contracts for these screens.
- [x] Add the client checklist, document library, version selector and local PDF reader. Allow page navigation, zoom and selection by page or rectangle on scans.
- [x] Distinguish disconnected, loading, confirmed empty, populated, denied, failed and stale views. Never infer an empty case list from a failed request.
- [x] Support a clearly labelled local session with authorized public or redacted files only. Hold edits in memory and warn before discarding. No seeded matters, simulated saves or local authorization bypass.

**Acceptance walkthrough** — Open an authorized multipage PDF, navigate to a chosen page, zoom and select a region. Resize to phone width without losing the page. Reject unreadable files with a recovery action. Verify that document content never enters network requests, logs or persistent browser storage.

**Verification record** — Clean install, lint, type check, production build and all 16 Chromium tests passed. The reader was exercised with the founder deck and separately with a PDF of the public workflow. Tests covered unreadable files, zoom, touch-sized layout, area selection, version separation, browser storage, request monitoring and reload warnings. See [desktop](design/workspace-desktop.jpg) and [mobile](design/workspace-mobile.jpg). Firefox and WebKit downloads were blocked. Session-only role descriptions do not enforce permissions.

## 3. Evidence, hearing preparation and frontend handoff

- [x] Build manual chronology, disputed facts, missing evidence, assigned follow-ups, research notes and authority citations. Keep uncertain dates and competing accounts visible.
- [x] Add brief editing, source links, split-screen review, mobile source return, revision history, reviewer comments, approval controls, hearing outcomes and next dates.
- [x] Complete API contracts and document every pending server operation, error response and permission requirement. Disable remote actions until connected. Never generate legal results or mark reviews complete locally.
- [ ] Run the entire regression suite and record browser versions, screen sizes, build results, accessibility findings and unresolved dependencies.

**Acceptance walkthrough** — Write a fact, link it to a real PDF page and open it from the brief. Return to the same paragraph with focus, scroll and unsaved text intact. Check that replacing a document cannot silently move the citation to another version. Verify an unavailable source blocks approval.

**Verification record** — A locked install, strict TypeScript, zero-warning lint and the production build passed. Chromium 156 passed all 19 Playwright tests. The suite includes 360, 768 and 1440 px layouts, keyboard checks, automated accessibility scans, Telugu content, 200% CSS zoom, multiple matters and an authorized multipage PDF. The split viewer returned to the edited paragraph at each width with scroll, text and focus intact. Replacing and removing documents, reopening revisions and carrying an outcome into the calendar were exercised. The dashboard loads without fetching the PDF engine.

**Still open** — Firefox and WebKit binaries are unavailable in this environment. Playwright's download host returned HTTP 403. CI includes both engines. Verify with assistive technologies before release. The [backend handoff](contracts/frontend-api.md) covers permissions, review decisions and storage. No remote mutation or identity service is enabled.

## Completion rules for every milestone

- [ ] Clean locked dependency install, type check, lint with zero warnings, component tests, browser tests and production build all pass. Confirm required tests actually ran.
- [ ] Check Chromium, Firefox and WebKit at 360, 768 and 1440 px. Review layouts at 200% zoom, keyboard navigation, screen-reader labels, English and Telugu text, reduced motion and WCAG 2.2 AA contrast.
- [ ] Resolve broken links, unexpected overflow, hydration errors, console errors and unhandled failures. Review visual changes against approved designs.
- [ ] Record defects, add regression tests for fixes and rerun affected checks. Keep the milestone open while any known frontend defect or required check remains unresolved.

Frontend completion permits backend integration only. Live authentication, firm isolation, durable saves, upload scanning, invitations, review approvals and recovery require server-side verification before real client use or publication.
