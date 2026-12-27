# Frontend integration contract

The proposed [TypeScript contract](../../src/contracts/api.ts) defines each HTTP method, route, input, success payload and minimum access. The [firm register](../backend.md) implements sign-in, sessions and core matter routes. Other operations remain planned. Local records must never be uploaded in the background when authentication becomes available. Opening a live account should start a different session.

## Shared rules

- Prefix all routes with `/api/v1`. Path parameters are opaque server identifiers except the one-based physical PDF page. Use query parameters for GET inputs, JSON for mutations and a binary response for page content. Return 200 for successful reads and edits, 201 for creates, 202 for queued jobs and 204 for deletes. Pagination uses an opaque cursor, ordered consistently within a matter. Default to 25 rows and cap requests at 100.
- Use secure HttpOnly same-site session cookies, CSRF protection on writes and private no-store responses. Identify the firm and user from the session. Verify any invitation and complete the identity provider challenge, including MFA, before granting access. Apply rate limits and return generic account discovery responses.
- Authenticate every private call. Restrict listings, searches, counts and recent activity to assigned matters within the active firm. The creator gets editor access. Editors and reviewers can also read. A firm administrator manages membership and grants without implicit document access. Revoke access immediately and check every linked ID in a transaction. Only allow a solo lawyer to self-approve through an explicit reviewer grant. Never infer a second reviewer.
- Send an idempotency key with retryable creates. Use If-Match with the last entity revision on updates, deletes and review decisions. Use a server-generated ID, revision, actor and timestamp. Return the new revision. Persist a minimal audit event with each mutation. Keep names, case text, file contents, credentials and signed URLs out of logs, analytics and traces.
- Encode dates as YYYY-MM-DD in the matter calendar. Empty strings mean unknown dates. Use epoch milliseconds for record timestamps and ISO timestamps for expiring grants. Split confirmed empty lists from loading, unavailable, forbidden and failed states. On network loss preserve authorized in-memory drafts while visibly marking them unsynced. On revocation hide protected information.

## Mapping and integrity

| Interface | Required server behavior |
| --- | --- |
| Pilot, invitations and sign-in | Record affirmative contact consent before returning a receipt. Use single-use invitation tokens and short-lived challenges. Clear all private state on logout. |
| Dashboard, matters and team | Apply matter access before aggregation, calendar filtering and search. Resolve displayed assignees to assigned user IDs when routing real work. Compact display preference can remain local. |
| Files | Issue one short-lived PUT grant per version. Enforce a 50 MiB PDF limit and inspect content before accepting completion. Quarantine and scan in isolation. Poll status until ready or failed. Authorize each requested page and serve a single-page PDF. Deny withdrawn and unscanned versions. Respect legal holds before deletion. |
| Marks, chronology and evidence | Store normalized top-left rectangles within the unit square. Validate version, physical page, label and optional rectangle against the authorized record. Derive filename and version number server-side. A mark is a shortcut. A citation owns its coordinates independently. Require an account with a source for an event and either zero or two cited accounts for an issue. Keep uncertain dates separate. |
| Research | Store the supplied name, citation, pinpoint and notes separately from factual evidence. No external authority lookup is implied. |
| Briefs | Capture the exact working draft revision. A revision freezes paragraph order, text, provenance, authority references and citation anchors. Keep review notes separate and append-only. Changes to the draft never mutate a captured revision. |
| Review | An editor requests review of one revision. An assigned reviewer explicitly returns or approves that revision only. Verify its draft revision and source availability again at decision time. Missing sources, changed versions needing review, blank facts or stale drafts block approval. New versions never inherit approval. |
| Outcomes | Record the outcome, optional order, follow-up, closed hearing and next hearing in one transaction. Keep the prior brief available for review. The next hearing has a fresh draft and an optional date. |

## Error handling

Every failure returns an ApiError with a request ID, a stable code and optional field descriptions without input values. Never silently retry non-idempotent writes.

| HTTP | Code | Client behavior |
| --- | --- | --- |
| 400 / 422 | validation | Focus the invalid field and preserve the draft |
| 401 | unauthenticated | Lock private views and require sign-in |
| 403 | forbidden | Remove access to content and protected actions |
| 404 | missing | Show an unavailable record without confirming another firm's data exists |
| 409 | conflict | Explain the incompatible state and offer a refresh |
| 409 / 410 | unavailable_source | Preserve citation identity, show the issue and block approval |
| 412 | version_mismatch | Compare the latest revision before resubmitting |
| 413 / 415 | too_large / unsupported | Reject the file with size or format guidance |
| 429 | rate_limit | Honor Retry-After |
| 5xx | server | Report a temporary service failure with the request ID |

Before any live pilot, test cross-firm isolation, revocation, signed URL scope, file scan failures, conflict recovery, duplicate writes, review races and restoration from backups. Frontend tests cannot establish those guarantees.
