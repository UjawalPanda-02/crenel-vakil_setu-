# Vakil Setu | Product and engineering blueprint

Planning draft 01 · Crenel · No implementation or deployment

## The first decision

Build around the moment a senior asks an associate, “Where in the file does it say that?” From a hearing brief, one click should open the exact version and page the associate cited. Returning should restore the same paragraph, scroll position and review state. A solo advocate should be able to complete this loop without inviting anyone.

**Pilot audience.** Start with Andhra Pradesh civil and commercial litigation. Recruit district and High Court practitioners in Guntur and Vijayawada. The founder deck proposes 4–5 firms over three months. Its six conversations are discovery evidence. Pricing, revenue, adoption and time savings remain hypotheses. Never present them as customer results.

**Source decisions.** The Demo Day deck (slides 3, 5, 9–11) sets the audience, Telugu requirement, checklist and pilot. The workflow DOCX (sections 2–7, 12 and 14) describes recurring preparation across courts. Treat its examples as research prompts. The founder's current real-data requirement governs the design.

| Workflow from the notes | First usable version | Deferred |
|---|---|---|
| Case file | Private PDF and scanned PDF library, manually labelled in Telugu or English, plus client document checklist | Email sync, OCR and classification |
| Chronology | Lawyer records a date or marks it uncertain, selects a passage and cites its page | Extracted events |
| Evidence and gaps | Link conflicting accounts side by side, assign an open question or missing document | Inferred contradictions |
| Research and drafting | Save a lawyer-supplied authority, citation, pinpoint and notes separately from case evidence | Licensed search integration and generated text |
| Hearing preparation | Advocate writes relief sought, arguments, risks and next steps, attaches citations and requests review | Generated briefs or predictions |
| Case memory | Version history, hearing notes, orders, owner and next date recorded by a person | Inferred directions or deadlines |

No seed records, scripted successes, invented metrics, canned answers or generated legal conclusions. Sorting and filtering stored entries are allowed. Any future AI feature needs a separate product decision, data permissions and evaluation. No model receives pilot documents.

## Frontend first

### Public site

Design a focused home page with the headline **“Open the source behind every fact in your hearing brief.”** Label the product as a private pilot. Use a typographic diagram of the journey from file to citation to hearing instead of a fabricated dashboard. Follow with a short workflow walkthrough, Telugu support scope, confidentiality details, approved founder bios and one primary action, **Request pilot access**. Keep **Sign in** separate.

- Routes /, /workflow, /privacy, /pilot and /sign-in. Keep the public site readable without JavaScript where practical.
- The pilot form asks for name, professional email, city, practice type and contact permission. No case details or attachments. Display receipt only after persistence. A founder reviews requests and issues invitations.
- Publish only implemented capabilities. Obtain permission before using founder photos or endorsements. Omit unverified security badges, counters and price claims.

### Private workspace

| Route under /app | Main decision | Primary action |
|---|---|---|
| /matters | What needs my attention before court? | Open or create a matter |
| /matters/[id] | What changed since the last hearing? | Review updates or add a hearing |
| /matters/[id]/files | What has the client supplied? | Upload a version or update the checklist |
| /matters/[id]/timeline | What happened and where is the evidence? | Cite a page and write an event |
| /matters/[id]/issues | Which accounts conflict or need support? | Link sources and assign follow-up |
| /matters/[id]/research | Which authority supports the argument? | Record a citation and pinpoint |
| /matters/[id]/hearings/[hearingId] | Is this version ready for court? | Write, review, approve or record outcome |
| /settings/team | Who can access each matter? | Assign or revoke access |

**Desktop layout for the first design review**

    Firm switcher     Matter title / Hearing                 Review status
    ─────────────────────────────────────────────────────────────────────
    Overview       │ Brief editor or chronology     │ Source viewer
    Documents      │ Selected paragraph             │ File · version · page
    Chronology     │ Source links and review notes  │ Original page + zoom
    Issues         │                                │ Highlight selection
    Research       │                                │
    Hearings       │ Save state · Request review    │ Return to citation

At wide widths use a 216 px rail and a resizable split pane. Collapse the rail on tablets. On phones use a full-screen page reader with a labelled return action. Keep an unsaved edit in memory while switching views. Warn before leaving. Never persist case content in browser storage. Prioritize reading and checking evidence on mobile.

**Visual system.** Use warm paper (#FAF9F5), ink (#142334), deep teal (#00665D) and muted brass accents. Use a serif for public headlines, a clear sans for controls and Noto Sans Telugu for Telugu passages. Keep original script, allow line expansion and test selection, zoom and mixed-script wrapping. Reserve brass for decoration. Pair status colours with words and icons. Use 160 ms fades for selection and 220 ms panel transitions, respect reduced motion and restore keyboard focus. Target WCAG 2.2 AA, visible focus and 44 px touch targets.

**Design states before integration.** Design disconnected, loading, confirmed empty, populated, denied, failed, stale and unsaved states. A disconnected list says “Workspace connection required.” Only a successful empty query can say “No matters yet.” No simulated upload progress or saved indicators. In frontend review use an authorized public or redacted PDF selected locally, held in memory, with manually selected page links. Until one is available, show the document picker. Disable server actions with a clear reason. No confidential files in design tools, screenshots or source control.

## One matter through two hearings

1. A firm owner invites an advocate. The advocate signs in with MFA, creates a matter and explicitly assigns team members. A solo practice uses a single-member firm.
2. The lawyer records the court, stage and hearing date if known. For district work emphasize exhibits and witnesses. For High Court work emphasize the challenged order, grounds and record references. Defer dedicated Supreme Court workflows.
3. The associate writes the intake checklist, uploads authorized files and identifies each version. A file remains quarantined until scanning passes. On a scanned page, select a rectangle and manually transcribe the relevant text. Preserve the original image.
4. The associate writes an event and cites the original PDF page. Store the physical page separately from the printed exhibit or bundle number. Undated events remain separate. Keep disputed assertions attributable to their source.
5. The lawyer writes a hearing brief, links factual claims to evidence and legal propositions to authorities. Unresolved items remain visible. A reviewer opens the sources, returns comments or approves the exact revision. A solo lawyer explicitly self-approves.
6. After court, record the outcome, upload the order and enter next steps. Show entries recorded since the last review with their authors and timestamps. Preserve the previous approved brief. A changed source requires renewed review before reuse.
7. At closure, apply the firm's agreed retention and legal hold policy. Record export and deletion events without retaining deleted text in logs.

## System architecture

Start with one TypeScript application and one isolated file worker. Small teams can release the interface and server together. Keep expensive or untrusted PDF processing outside the web request. Revisit service separation only after measuring queue delays and operating cost.

    Public browser ── CDN for public content ── Next.js public routes
    Signed-in browser ── Next.js workspace ── server API and authorization
                                                 ├── Managed identity + MFA
                                                 ├── PostgreSQL + row policies
                                                 ├── Private object storage
                                                 └── Durable job table
                                                          ↓
                                            Isolated scan and preview worker
                                                          ↓
                                            File status and private previews

- **Frontend** — Next.js App Router, React, TypeScript, CSS variables and Tailwind, accessible primitives and PDF.js loaded on demand. Self-host fonts and viewer assets. Use server rendering for public pages and client interaction for the reader.
- **Backend** — Same-origin route handlers with shared validation contracts. The server derives identity from secure sessions, checks firm membership and matter rights on every operation, and records mutations and audit events in one transaction. No privileged keys in the browser.
- **Storage** — Managed PostgreSQL for records and PostgreSQL full-text or substring search over permitted, user-entered text. Test Telugu search with fluent readers. Private encrypted object storage for originals and previews. Prefer a supported Indian region pending firm and provider review. A scan is viewable without OCR. Never imply its contents are searchable.
- **File path** — Authorize upload, issue a short-lived scoped upload grant, verify size and file signature, quarantine, scan in isolation, then publish the clean version privately. Retry jobs safely by version ID. Failed files stay inaccessible. Reauthorize page reads through the server. Avoid public URLs and shared caches.
- **Boundaries** — Public pilot requests live separately from case records. Firm administrators manage membership. Only assigned matter members see content. Editors contribute, reviewers approve, viewers read. Platform support has no routine case access. Enforce tenant and matter scope in database policies as well as application checks.

### Data and API contract

Every case record carries firm and matter scope. Use composite foreign keys to reject cross-matter links. Record author, timestamps and revision on edits. Store hearing dates as local calendar dates and timed hearings with their timezone.

    Firm → Membership ← User
    Firm → Matter → MatterAccess
    Matter → ChecklistItem / Issue / Authority / Hearing
    Matter → Document → DocumentVersion → PageAnchor
    Matter → Event ↔ PageAnchor
    Hearing → Brief → BriefRevision → Claim ↔ PageAnchor or Authority
    BriefRevision → Review
    Hearing → Outcome / FollowUp
    Firm → AuditEvent

An anchor stores immutable version ID, physical page, optional normalized coordinates, optional quotation and printed label. A replacement creates a new version. Never silently redirect a citation. If a source is unavailable, show the reason when permitted and block approval of dependent claims until resolved.

| API under /api/v1 | Required behaviour |
|---|---|
| POST /pilot-requests | Validate consent, rate limit, return receipt after commit |
| GET or POST /matters | List only accessible matters with pagination or create one with its owner |
| POST /matters/{id}/uploads | Authorize a single file and return upload instructions and status ID |
| GET /matters/{id}/versions/{version}/pages/{page} | Check access, scan status and page range before streaming |
| POST /matters/{id}/events | Validate anchors in the same matter and preserve date uncertainty |
| POST /matters/{id}/briefs/{brief}/reviews | Verify reviewer and exact revision, reject stale approval |
| POST /matters/{id}/hearings/{hearing}/outcomes | Save the human-entered record and follow-ups atomically |

Use idempotency keys for retried writes, revision checks for simultaneous edits and conflict resolution before overwriting. Return a safe error and request ID. Never log legal text. Treat denied or unavailable data separately from an empty list.

## Proposed repository structure

Create these directories during implementation. Keep routes thin and group screens with their feature logic. Only shared contracts cross the browser/server boundary.

    docs/
      vakil-setu-blueprint.md
      design/                 screen flows, tokens, accessibility decisions
      contracts/              API descriptions and state transitions
      operations/             retention, incident and recovery procedures
    public/                   approved brand assets and fonts only
    src/
      app/
        (public)/             home, workflow, privacy, pilot
        (auth)/               sign-in and invitations
        app/                  protected matters and team routes
        api/v1/               HTTP handlers added in backend phase
      components/
        ui/                   controls, dialogs, states
        workspace/            rail, split pane, source drawer
      features/
        matters/  files/  checklist/  timeline/  issues/
        research/  hearings/  reviews/  team/
      styles/                 tokens, typography, motion, print
      contracts/              request, response and error schemas
      server/
        auth/  policies/  services/  repositories/  storage/  audit/
    workers/files/            quarantine, scanning and page previews
    db/migrations/            versioned schema and access policies
    tests/
      accessibility/  integration/  permissions/  e2e/
    .github/workflows/        validation and controlled releases

## Delivery and acceptance

| Order | Work | Evidence needed to proceed |
|---|---|---|
| 1 · Design | Review public home, matter list, split reader, hearing brief and mobile return flow | Advocates can explain how to find and verify a fact. Confirm Telugu readability and review roles. |
| 2 · Frontend | Build responsive navigation, design system, forms and local PDF interaction | Keyboard and touch users can select a real page and return without losing context. Disconnected controls never report success. |
| 3 · Backend | Add identity, tenant policies, storage, scanning, versioned writes and review | Two authorized test workspaces cannot access each other's files via list, search, page or export. Test revoked access, duplicate writes, scan failures and stale approvals. |
| 4 · Integration | Connect one full matter through two hearings | A lawyer verifies every cited page after reload and can reopen the original approved revision after a replacement upload. |
| 5 · Private pilot | Deploy isolated staging and production, then invite approved firms | Review confidentiality terms, lawful handling, vendor access and deletion with counsel. Verify backup restore, rollback, monitoring, incident contacts, TLS and MFA before real client intake. |
| 6 · Public release | Publish approved public content and keep the workspace invitation-only initially | Confirm pilot evidence, support capacity and actual cost per active matter before wider access. |

Run type checks, accessibility checks, production build, permission tests and end-to-end checks in CI as each layer becomes available. Use authorized public or redacted material in isolated testing. Keep production documents out of staging. Use backward-compatible migrations, retain the last working release and rehearse rollback. Exclude private pages from indexing, analytics capture and caching.

**Pilot scorecard.** With consent, compare the same preparation task using the firm's existing workflow and Vakil Setu. Include checking and correction time. Record correct page links divided by links audited, material omissions found by the reviewer, return use before the next hearing, cost per active matter and actual willingness to pay. Report sample sizes and missing observations. Pause expansion for any unresolved access leak or silent citation mismatch.

**First design review.** Ask an associate to locate a disputed fact, open the cited page and hand the brief to a senior. Ask the senior to challenge the source and return the brief. Observe where each loses context. Use that evidence to refine navigation before building additional screens.
