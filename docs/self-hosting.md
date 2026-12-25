# Self-Hosting The IconKit Web App

The IconKit composer is a static Vite application with no server-side runtime,
database, account system, or generation API. Source inspection, composition,
rasterization, ZIP creation, and downloads happen in the browser.

## Build

From a clean repository checkout:

```sh
nvm install
corepack enable
corepack pnpm install --frozen-lockfile
corepack pnpm --filter @icon-kit/web build
```

Deploy the generated `apps/web/dist` directory to a static host. The current
build expects to be served from the origin root, not an arbitrary URL
subdirectory.

Preview the production build locally:

```sh
corepack pnpm --filter @icon-kit/web preview
```

## Hosting Requirements

- Serve `index.html` and fingerprinted assets over HTTPS in production.
- Serve `.wasm` files with the `application/wasm` content type.
- Do not rewrite missing `.js`, `.css`, `.png`, or `.wasm` asset requests to
  `index.html`.
- Preserve the fingerprinted asset filenames produced by Vite.
- Allow browser downloads created from in-memory blob URLs.

No writable storage or API route is required. Standard static hosts, object
storage with website delivery, and a conventional web server can all serve the
build.

## Privacy And Operations

The upstream app contains no analytics, advertising, account, or upload code.
A hosting provider may still record ordinary request metadata such as IP
addresses and user agents. Operators should disclose their own logging,
analytics, CDN, or monitoring additions separately from IconKit's local asset
processing. See the [privacy model](privacy.md).

## Release Verification

Before deployment, run:

```sh
corepack pnpm run typecheck
corepack pnpm run test
corepack pnpm run test:e2e
corepack pnpm run build
```

The browser smoke test verifies the critical sample, preview, config download,
ZIP download, invalid-input recovery, and catalog-composer flows.
