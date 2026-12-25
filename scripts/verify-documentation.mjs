import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const requiredGuides = [
  'docs/getting-started.md',
  'docs/configuration.md',
  'docs/presets.md',
  'apps/web/README.md',
  'docs/self-hosting.md',
  'docs/privacy.md',
  'NOTICE',
];

const trackedMarkdown = execFileSync('git', ['ls-files', '-z', '--', '*.md'], {
  cwd: repositoryRoot,
  encoding: 'utf8',
})
  .split('\0')
  .filter(Boolean);

const errors = [];
const rootReadme = readFileSync(resolve(repositoryRoot, 'README.md'), 'utf8');

for (const guide of requiredGuides) {
  const guidePath = resolve(repositoryRoot, guide);
  if (!existsSync(guidePath) || !statSync(guidePath).isFile()) {
    errors.push(`Required public guide is missing: ${guide}`);
    continue;
  }

  if (readFileSync(guidePath, 'utf8').trim().length === 0) {
    errors.push(`Required public guide is empty: ${guide}`);
  }

  if (guide !== 'NOTICE' && !rootReadme.includes(`(${guide})`)) {
    errors.push(`README.md does not link to required guide: ${guide}`);
  }
}

const inlineLink = /!?\[[^\]]*\]\(([^)\s]+)(?:\s+["'][^"']*["'])?\)/g;

for (const markdownFile of trackedMarkdown) {
  const sourcePath = resolve(repositoryRoot, markdownFile);
  const source = readFileSync(sourcePath, 'utf8');

  for (const match of source.matchAll(inlineLink)) {
    const destination = match[1];
    if (
      destination.startsWith('#') ||
      /^[a-z][a-z\d+.-]*:/i.test(destination)
    ) {
      continue;
    }

    let localTarget;
    try {
      localTarget = decodeURIComponent(destination.split(/[?#]/, 1)[0]);
    } catch {
      errors.push(`${markdownFile}: invalid URL encoding in ${destination}`);
      continue;
    }

    const targetPath = resolve(dirname(sourcePath), localTarget);
    if (
      targetPath !== repositoryRoot &&
      !targetPath.startsWith(`${repositoryRoot}${sep}`)
    ) {
      errors.push(
        `${markdownFile}: link escapes the repository: ${destination}`,
      );
      continue;
    }

    if (!existsSync(targetPath)) {
      errors.push(`${markdownFile}: broken local link: ${destination}`);
    }
  }
}

if (errors.length > 0) {
  console.error('Documentation verification failed:');
  for (const error of errors) console.error(`- ${error}`);
  process.exitCode = 1;
} else {
  console.log(
    `Verified ${requiredGuides.length} required guides and local links in ${trackedMarkdown.length} Markdown files.`,
  );
}
