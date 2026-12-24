# Vakil Setu

Public frontend for Crenel’s proposed legal workspace pilot. Built with Next.js App Router, React, strict TypeScript and CSS. Fontsource packages serve DM Sans, Source Serif 4 and Noto Sans Telugu locally. The courthouse on the homepage is an original AI-generated illustration, not a photograph or an endorsement.

## Development

Use Node.js 24 and npm from the repository root.

```sh
npm ci
npm run dev
```

The default route is `/`. The public walkthrough is available from the hero and at `/workflow`. Other routes include `/about`, `/security`, `/privacy` and `/pilot`. No credentials or environment variables are required. The pilot form only validates in the browser. The `/sign-in`, `/invitation` and `/mfa` screens have disabled inputs pending identity integration. Do not enter client information.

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
