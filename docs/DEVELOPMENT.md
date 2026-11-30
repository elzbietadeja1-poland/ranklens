# Development and verification

Install dependencies with `npm ci --include=dev` from the repository root. This is a single Next.js project; all application code is under `src/`. There is no workspace-specific installation.

## Required checks

```sh
npm test
npm run typecheck
npm run build
```

GitHub Actions runs these checks on pushes and pull requests. The 42 original unit tests cover dataset consistency, rank parsing, interval arithmetic, trends, targets, peer suggestions, CSV validation and local workflows. Additional assertions cover demo reset/isolation, shared comparison validation and range-aware summaries.

## Vercel settings

Set Root Directory to the repository root, not the former `apps/web` directory. Use the Next.js preset, build command `npm run build`, and install command `npm ci --include=dev`. Root `vercel.json` declares the install command. Remove old monorepo output-directory overrides.

The TypeScript compiler and React/Node type packages are root development dependencies and are required during build. Type checking remains enabled.

## Browser checks (optional)

After building, serve the static export on port 3100. This optional helper command requires Python 3:

```sh
python -m http.server 3100 --bind 127.0.0.1 --directory out
```

In another terminal, from the repository root:

```sh
npx --yes --package @playwright/cli playwright-cli open http://127.0.0.1:3100/
npx --yes --package @playwright/cli playwright-cli run-code --filename tests/browser/landing.cjs
npx --yes --package @playwright/cli playwright-cli run-code --filename tests/browser/workspace.cjs
npx --yes --package @playwright/cli playwright-cli run-code --filename tests/browser/experience.cjs
npx --yes --package @playwright/cli playwright-cli close
```

The experience check resets storage in this dedicated test-browser profile. Do not use a profile containing work you want to keep. Generated screenshots, PDFs and browser logs are ignored.

## Local production preview

```sh
npm run build
npm start
```

Because this project uses static export, the start script serves `out/` instead of calling `next start`.

## Packaging

```sh
python scripts/package-source.py
```

The optional Python helper creates a source ZIP under `output/`. If `out/index.html` exists, it also creates a static-site ZIP. An explicit allowlist excludes local credentials, dependencies, builds and `.git`.

The report font is bundled with its SIL Open Font License. `scripts/fetch-report-font.py` can regenerate it from the official Noto repository; routine builds work offline once npm dependencies are installed.
