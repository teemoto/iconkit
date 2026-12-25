import { execFileSync, spawnSync } from 'node:child_process';
import {
  appendFileSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

const version = '1.2.3-alpha.4';
const commit = '0123456789abcdef0123456789abcdef01234567';
const script = new URL('./release-manifest.mjs', import.meta.url).pathname;
const temporaryDirectories = [];

const fixture = () => {
  const directory = mkdtempSync(join(tmpdir(), 'iconkit-manifest-test-'));
  temporaryDirectories.push(directory);
  writeFileSync(join(directory, `icon-kit-core-${version}.tgz`), 'core');
  writeFileSync(join(directory, `icon-kit-cli-${version}.tgz`), 'cli');
  return directory;
};

const run = (command, directory) =>
  execFileSync(process.execPath, [script, command, version, directory], {
    encoding: 'utf8',
    env: { ...process.env, GITHUB_SHA: commit },
  });

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

describe('release manifest', () => {
  it('records and verifies the reviewed artifact identity', () => {
    const directory = fixture();
    expect(run('create', directory)).toContain('Created release-manifest.json');

    const manifest = JSON.parse(
      readFileSync(join(directory, 'release-manifest.json'), 'utf8'),
    );
    expect(manifest).toMatchObject({
      schemaVersion: 1,
      version,
      tag: `v${version}`,
      commit,
      npmDistTag: 'alpha',
    });
    expect(manifest.artifacts).toHaveLength(2);
    expect(run('verify', directory)).toContain(
      'Verified reviewed release artifacts',
    );
  });

  it('rejects a tarball changed after review', () => {
    const directory = fixture();
    run('create', directory);
    appendFileSync(join(directory, `icon-kit-cli-${version}.tgz`), 'tampered');

    const result = spawnSync(
      process.execPath,
      [script, 'verify', version, directory],
      {
        encoding: 'utf8',
        env: { ...process.env, GITHUB_SHA: commit },
      },
    );
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('@icon-kit/cli sha256 does not match');
  });
});
