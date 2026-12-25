import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile, readdir, stat, writeFile } from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';

const [command, version, artifactDirectory = 'release-artifacts'] =
  process.argv.slice(2);
const versionPattern = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;

if (!['create', 'verify'].includes(command) || !versionPattern.test(version)) {
  throw new Error(
    'Usage: node scripts/release-manifest.mjs <create|verify> <version> [artifact-directory]',
  );
}

const directory = resolve(artifactDirectory);
const manifestPath = join(directory, 'release-manifest.json');
const distTag = version.includes('-') ? 'alpha' : 'latest';
const expectedArtifacts = [
  {
    package: '@icon-kit/core',
    file: `icon-kit-core-${version}.tgz`,
  },
  {
    package: '@icon-kit/cli',
    file: `icon-kit-cli-${version}.tgz`,
  },
];

const currentCommit = () => {
  const commit =
    process.env.GITHUB_SHA ??
    execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  if (!/^[a-f\d]{40}$/i.test(commit)) {
    throw new Error(`Invalid release commit: ${commit}`);
  }
  return commit.toLowerCase();
};

const describeArtifact = async ({ package: packageName, file }) => {
  const path = join(directory, file);
  const [contents, metadata] = await Promise.all([readFile(path), stat(path)]);
  return {
    package: packageName,
    file,
    bytes: metadata.size,
    sha256: createHash('sha256').update(contents).digest('hex'),
  };
};

if (command === 'create') {
  const files = (await readdir(directory)).filter((file) =>
    file.endsWith('.tgz'),
  );
  const expectedFiles = expectedArtifacts.map(({ file }) => file).sort();
  if (JSON.stringify(files.sort()) !== JSON.stringify(expectedFiles)) {
    throw new Error(
      `Expected only ${expectedFiles.join(', ')}; found ${files.sort().join(', ') || 'no tarballs'}.`,
    );
  }

  const manifest = {
    schemaVersion: 1,
    version,
    tag: `v${version}`,
    commit: currentCommit(),
    npmDistTag: distTag,
    artifacts: await Promise.all(expectedArtifacts.map(describeArtifact)),
  };
  await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`Created ${basename(manifestPath)} for v${version}.`);
} else {
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  const failures = [];

  if (manifest.schemaVersion !== 1) failures.push('schemaVersion must be 1');
  if (manifest.version !== version) failures.push('version does not match');
  if (manifest.tag !== `v${version}`) failures.push('tag does not match');
  if (manifest.commit !== currentCommit())
    failures.push('commit does not match');
  if (manifest.npmDistTag !== distTag)
    failures.push('npm dist-tag does not match');
  if (!Array.isArray(manifest.artifacts))
    failures.push('artifacts must be an array');

  const actualArtifacts = await Promise.all(
    expectedArtifacts.map(describeArtifact),
  );
  for (const actual of actualArtifacts) {
    const recorded = manifest.artifacts?.find(
      (artifact) => artifact.package === actual.package,
    );
    if (!recorded) {
      failures.push(`${actual.package} is missing from the manifest`);
      continue;
    }
    for (const field of ['file', 'bytes', 'sha256']) {
      if (recorded[field] !== actual[field]) {
        failures.push(`${actual.package} ${field} does not match`);
      }
    }
  }

  if (manifest.artifacts?.length !== expectedArtifacts.length) {
    failures.push('manifest must describe exactly two artifacts');
  }

  if (failures.length > 0) {
    throw new Error(
      `Release manifest verification failed: ${failures.join('; ')}.`,
    );
  }
  console.log(`Verified reviewed release artifacts for v${version}.`);
}
