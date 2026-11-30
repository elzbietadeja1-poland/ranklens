# RankLens

University rankings intelligence built with Next.js, React and TypeScript. Explore your position, compare meaningful peers and export a consistent leadership brief.

![RankLens landing page and product preview](public/images/landing.png)

## Run locally

Requires Node.js 22.12+ and npm. From the repository root:

```sh
npm ci --include=dev
npm run dev
```

Open **http://127.0.0.1:3000**. Choose **Try the live demo** for a prepared comparison, or **Open workspace** to select a university and role. No API keys or external services are required.

| Route                | Purpose                                  |
| -------------------- | ---------------------------------------- |
| `/`                  | Landing page and product preview         |
| `/workspace/`        | Rankings workspace and institution setup |
| `/workspace/?demo=1` | Isolated, resettable sample workspace    |

## Where the code lives

This is one Next.js application. All application code is under `src/`; there are no separate workspace packages to install.

```text
src/
  app/                      App Router pages, root layout and global styles
    page.tsx                Landing page route
    workspace/page.tsx      Application route
  components/
    landing/                Landing page and perspective product renders
    charts/                 Ranking trajectory chart
    rankings/               Peer table and source-aware rank labels
    ui/                     Reusable panel, badge and empty state
  features/
    workspace/              Application shell and browser state provider
    benchmarking/           Peer selection and similarity explanations
    brief/                  Leadership briefing
    targets/                Strategic targets and calibration rounds
    comparisons/            Shared links and change summaries
    data/                   Published facts and reconciliation
    issues/                 Reports and product/institution requests
    settings/               Calibration and saved comparisons
    auth/                   Demo registration
  lib/
    rankings/               Parsing, comparisons, trends, peer scoring and demo rules
    workspace/              Roles, permissions and local workflow rules
    reports/                PDF generation and licensed Unicode font
  data/                     Runtime ranking data and source CSVs
  types/                    Domain type definitions
public/                     Static images and assets
tests/
  unit/                     Analytical and workflow regression tests
  browser/                  Browser verification scenarios
scripts/                    Local static server and packaging helpers
docs/                       Architecture, data scope and development guide
```

Next.js configuration, TypeScript configuration, npm manifest/lockfile and Vercel configuration all live at the repository root. Imports use the `@/` alias for `src/`.

## Features

- Rank trajectories, edition-to-edition changes and peer-group standing.
- Explainable peer suggestions with configurable weights and evidence coverage.
- Source details alongside published positions; explicit handling of ties, bands and missing values.
- Strategic targets, independent calibration rounds and internal-data reconciliation.
- CSV export and a one-page leadership PDF with a vector chart and clickable sources.
- Shareable public comparisons and an isolated, resettable demo.
- Responsive landing page and simulated role-specific workflows, reports and requests.

## Commands

| Command             | Purpose                                       |
| ------------------- | --------------------------------------------- |
| `npm run dev`       | Start Next.js development server              |
| `npm test`          | Run analytical and workflow regression tests  |
| `npm run typecheck` | Check TypeScript                              |
| `npm run build`     | Create the production build and static export |
| `npm start`         | Serve the built `out/` directory locally      |

The build exports static files to `out/`. Generated files and installed dependencies are ignored by Git. On Windows, `START_WEB.cmd` launches development after dependency installation.

## Vercel

- **Root Directory:** repository root (`./` or empty); remove any old `apps/web` setting.
- **Framework Preset:** Next.js.
- **Build Command:** `npm run build`.
- **Install Command:** `npm ci --include=dev`, also declared in root `vercel.json`.
- **Output Directory:** framework default; do not retain an old monorepo path override.

TypeScript and the required React/Node type packages are declared in the root manifest and must be installed during the build. Do not omit development dependencies for installation before `next build`.

## Data and prototype scope

The dataset contains **32 institutions, four QS editions (2024-2027) and 128 ranking observations**, with source URLs and retrieval dates. It is a curated sample, not the complete ranking. Indicator scores are not included; the application describes movement without claiming its causes.

Accounts and roles are simulated. The workspace is stored in this browser on this device. Production authentication and server-enforced tenant isolation are not provided. Do not enter confidential data.

Demo scenarios and shared comparisons are temporary and do not overwrite saved workspaces. The demo's Top 200 by 2030 target is explicitly illustrative. Shared links include public comparison selections, not internal figures or targets.

## Further reading

- [Architecture](docs/ARCHITECTURE.md)
- [Development and tests](docs/DEVELOPMENT.md)
- [Data model and provenance](docs/DATA.md)
- [PDF font licence](src/lib/reports/fonts/FONT-LICENSE.txt)

RankLens is an independent prototype and is not affiliated with QS.
