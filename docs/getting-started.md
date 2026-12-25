# Getting Started With IconKit

IconKit can run as a one-off CLI, a project dependency, or a local browser
composer. The current public release is an alpha, so use the explicit `alpha`
tag until a stable release is published.

## Requirements

- Node.js `24.11.1` through the Node 24 release line
- An SVG or PNG no larger than 5 MiB, or a bundled Lucide catalog icon

IconKit performs generation locally. The CLI does not require an image editor,
native image library, account, or network access after npm installation.

## Generate A Complete Kit

Run the published CLI without adding it to your project:

```sh
corepack pnpm dlx @icon-kit/cli@alpha generate \
  --source logo.svg \
  --out iconkit-output \
  --zip
```

The output contains web favicon, PWA, iOS, Android, and Chrome extension
assets, along with the original source, portable configuration, generated-file
manifest, and ZIP archive.

To select only some targets:

```sh
corepack pnpm dlx @icon-kit/cli@alpha generate \
  --source logo.png \
  --preset web-favicon,pwa \
  --out public
```

Existing generated files are refused by default. Add `--overwrite` only when
replacing that output is intentional.

## Save And Reproduce A Configuration

Create a starter configuration:

```sh
corepack pnpm dlx @icon-kit/cli@alpha init --source logo.svg
```

Validate and generate it:

```sh
corepack pnpm dlx @icon-kit/cli@alpha validate --config iconkit.config.json
corepack pnpm dlx @icon-kit/cli@alpha generate \
  --config iconkit.config.json \
  --out iconkit-output \
  --zip
```

File-source paths are resolved relative to the configuration file. Catalog
configs contain a pinned Lucide ID and do not need a separate source file.

## Install In A Project

Pin the alpha CLI when it is part of a repeatable project or CI workflow:

```sh
corepack pnpm add --save-dev @icon-kit/cli@alpha
corepack pnpm exec iconkit presets
```

Library consumers can install the shared engine directly:

```sh
corepack pnpm add @icon-kit/core@alpha
```

See the [core API reference](../packages/core/README.md) for initialization and
generation examples.

## Run The Browser Composer

The web composer currently runs from the repository:

```sh
git clone https://github.com/teemoto/iconkit.git
cd iconkit
nvm install
corepack enable
corepack pnpm install --frozen-lockfile
corepack pnpm dev
```

Open `http://127.0.0.1:5173`. See the [web UI guide](../apps/web/README.md) and
[self-hosting guide](self-hosting.md).

## Troubleshooting

### The Node.js engine is unsupported

Run `nvm install` and `nvm use` in the repository, or install a supported Node
24 version for the published CLI.

### A saved file configuration asks for a source

Browsers cannot silently read local paths. Select the original source file;
IconKit checks its saved SHA-256 digest when one is present. The CLI resolves
the path directly from the config location.

### Generation refuses existing files

IconKit prevents accidental replacement. Choose a new output directory or pass
`--overwrite` after reviewing the destination.

### The browser app fails while loading WASM

Confirm the static host serves `.wasm` files with `application/wasm` and does
not rewrite asset requests to HTML. See [self-hosting](self-hosting.md).

### An SVG is rejected

IconKit accepts a bounded static subset. Scripts, external resources, fonts,
animation, event handlers, and unsupported filters are rejected so browser and
CLI output remain safe and deterministic. Simplify or outline the unsupported
content and try again.
