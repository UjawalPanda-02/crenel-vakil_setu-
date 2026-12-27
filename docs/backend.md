# Backend milestone 1 · Firm register

The first private workflow is **Sign in → Assigned matters → New matter → Save matter**. Search by name or court, open an assigned matter to edit it, and sign out when finished. The register at `/firm` stores matter details in PostgreSQL. The local PDF and preparation tools at `/app` stay in memory. No synchronization or import occurs.

## Connect a staging environment

1. Use a dedicated PostgreSQL 17 database with a separate migration owner. Apply [001_foundation.sql](../db/001_foundation.sql) once as an owner with permission to create the cluster role. Grant the resulting `vakil_runtime` group to a dedicated inheriting login with no ownership, superuser, role creation, schema creation or row security bypass privileges. Keep database access private to the application and trusted provisioning service. The server checks row security at transaction start.
2. Register a confidential OpenID Connect web client with HTTPS discovery, authorization code flow, PKCE S256, signed ID tokens and a redirect URI of `<VAKIL_ORIGIN>/api/v1/auth/callback`. Require MFA at the provider. The provider must include `auth_time` and the value `mfa` in the ID token's `amr` array. This version requests recent authentication within five minutes. Check compatibility in staging.
3. Set server-only secrets through the deployment environment. Use `DATABASE_URL` for the restricted login with verified TLS, `VAKIL_ORIGIN` for the exact HTTPS origin without a trailing slash, and `OIDC_ISSUER`, `OIDC_CLIENT_ID`, `OIDC_CLIENT_SECRET` for the provider. Never put values in a public variable, a browser form, chat or Git.
4. After verifying the firm's authorization, a trusted operator creates a firm in `vakil.firms` and a member in `vakil.members` using the firm UUID and verified issuer and subject. Email alone cannot establish membership. A provider identity can currently belong to one firm. No default account exists. Deactivate a member and delete their sessions together when offboarding. Signing out revokes the current app session only.
5. Build and start the app. Verify the real provider, proxy headers, session expiry, revocation, backup restoration and monitoring with approved nonconfidential data before any pilot. Use private no-store responses, strip query strings from logs, set body size and timeout limits, and configure rate limiting at ingress and the identity provider. These operational controls remain unverified.

## Implemented routes

All routes use `/api/v1`. Mutations check the configured origin. Sessions use opaque four-hour Secure HttpOnly cookies and server-side token digests. The register binds requests to the tab's starting account session. Sessions and grants are rechecked on requests. There is no live revocation notification.

| Operation | Behavior |
| --- | --- |
| POST /auth/start and GET /auth/callback | Browser redirects through provider authentication. Unapproved membership and failed MFA yield no new session. |
| GET or DELETE /session | Read the active identity or revoke the session. |
| GET /matters | Returns up to 25 assigned rows ordered by UUID. Supports q, cursor and scheduled or none filters. Counts and pending filters await the checklist and document tables. |
| POST /matters | Requires a UUID Idempotency-Key. Repeating the original payload returns the current record. A conflicting payload returns 409. The creator receives editor access. |
| GET or PATCH /matters/:id | Reads require a grant. Updates require editor access and a quoted If-Match revision. A stale revision returns 409. Each committed write creates an audit entry. |

## Integration checks

Use a disposable, local PostgreSQL cluster and a local administrator URL in `TEST_ADMIN_URL`. Install Chromium with Playwright and have OpenSSL on PATH. Run `npm run build` and `npm run test:backend`. The test starts a separate Next process and a temporary TLS provider on loopback ports 3159–3161. It creates a random test database and restricted login and removes them on completion. Test identities never enter the app database. The provider exists only in the test runner.

The next backend work covers invitations and grant management, durable checklists, quarantined uploads and scanning, preparation records and approval workflows. Do not enter confidential case information until the operational and security checks are complete.
