# Vakil Setu

Public frontend for Crenel’s proposed legal workspace pilot. Built with Next.js App Router, React, strict TypeScript and CSS. Fontsource packages serve DM Sans, Source Serif 4 and Noto Sans Telugu locally. The courthouse on the homepage is an original AI-generated illustration, not a photograph or an endorsement.

## Development

Use Node.js 24 and npm from the repository root.

```sh
npm ci
npm run dev
```

The default route is `/`. The public walkthrough is available from the hero and at `/workflow`. Other routes include `/about`, `/security`, `/privacy` and `/pilot`. No credentials or environment variables are required. The pilot form only validates in the browser. Sign-in is disabled without server configuration. Invitation redemption remains disabled and MFA takes place at the identity provider. Do not enter client information.

## Verification

```sh
npm run lint
npm run typecheck
npm run build
npx playwright install --with-deps chromium firefox webkit
npm test
```

Playwright starts the production server on port 3123. Use `npm run start` after building to serve the site manually on port 3000. On a restricted machine with system Chromium, run the Chromium subset using `CHROMIUM_PATH=/usr/bin/chromium npm test -- --project=chromium`. The GitHub Actions workflow runs all three browser projects. ESLint 9 is retained for compatibility with the React, import and accessibility plugins in the Next.js preset. Revisit this when their peer ranges support ESLint 10.

See the [product blueprint](docs/vakil-setu-blueprint.md) and [milestones](docs/frontend-milestones.md).

## Local case workspace

Open `/app` directly or choose **Product → Local workspace**. This is an isolated, temporary workspace. It cannot read any firm account. Use only public or redacted documents you have permission to open. Do not use live case information.

1. Choose **New matter** and enter the matter name. Court, stage, next hearing and notes are optional. Dates sort as local calendar days.
2. Use **Checklist** to track requested documents. The dashboard reflects actual entries and outstanding requests. Select a calendar date to narrow the hearing list.
3. Under **Documents**, select an unlocked PDF up to 50 MB. Open a page, zoom, use **Mark page** or choose **Select area** and drag over a scan. Add a second version and switch versions to review the original marks.
4. Changes live in memory. Browser navigation inside the workspace uses hash fragments and random identifiers. Reloading or closing the tab discards the session. Some mobile browsers suppress exit warnings. **Settings → Clear local session** clears all records after confirmation.

Team role descriptions are informational. Invitations, account management, access enforcement, permanent storage, OCR and cloud sync require later integrations. Page images are rendered locally without a searchable or screen-reader text layer. The file illustration is AI-generated.

The build and development scripts copy PDF.js assets from the locked npm package into the ignored `public/pdfjs` folder. No external PDF service is used. Workspace tests use a multipage print of the public workflow by default. To verify an authorized multipage PDF instead, set `PUBLIC_PDF` to its absolute path only when running the tests. Keep source documents outside the repository. Browser tracing is disabled for workspace tests.

## Preparing for a hearing

Open a matter and use **Chronology** to record an attributed fact and select an exact PDF page or a marked area. **Evidence** tracks conflicting statements, missing records and follow-ups. **Research** holds authorities and notes supplied by the advocate.

In **Hearings**, add a paragraph from the chronology or research library, or write it directly. Select its source to check the original version. **Return to text** goes back to the draft. Capture a revision for local comments. A captured revision is read-only and carries no approval. Recording the outcome closes the hearing, keeps the old brief and starts a new one. All of this stays in the current tab.

The [API handoff](docs/contracts/frontend-api.md) describes the proposed backend operations, permissions and errors. See the [firm register setup](docs/backend.md) for the implemented authentication and matter routes. Review decisions are still disconnected.
