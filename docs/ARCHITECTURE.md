# Architecture

## One Next.js application

`src/app` follows the Next.js App Router conventions. It owns the landing route, workspace route, root layout, metadata and global stylesheet. Reusable UI is in `src/components`; product workflows are organized by domain in `src/features`. Static assets are in `public`.

`src/lib/rankings` contains parsing, interval comparisons, movement, trend, peer scoring and presentation rules. `src/lib/workspace/rules.cjs` contains role and local workflow rules. Source data is in `src/data`, with domain contracts in `src/types`. Framework and browser APIs stay outside the analytical rules.

The original tested analytical functions remain CommonJS modules during migration; the interface and integration layer use TypeScript. A root `@/*` path alias maps to `src/*`. There is a single npm manifest and lockfile, without npm workspaces or internal package dependencies.

## State and exports

The workspace provider owns loading, transactional draft updates, errors and browser-local persistence. A failed operation does not commit its draft. CSV, text and PDF exports use browser downloads. Demo and shared-comparison state stays in memory and does not overwrite the saved workspace.

Storage uses a versioned key. Corrupt or unavailable storage produces a visible message. Prototype roles are for evaluating the experience rather than protecting sensitive institutional information.

## Build and hosting

`next.config.ts` enables static export with trailing-slash routes. `npm run build` creates `out/`; `npm start` serves it locally. Root `vercel.json` explicitly includes development dependencies during installation so the TypeScript compiler and type packages are available for the build.

## Production pilot

Replace device-local persistence with an authenticated API and durable database. Authorize every mutation against institutional membership. Add SSO, per-user export quotas, access audit events and server-side hiding of unrevealed estimates. No production service or credentials are provisioned in this prototype.
