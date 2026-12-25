import { describe, expect, it } from 'vitest';
import { verifyReleaseEvidence } from './verify-public-release.mjs';

const version = '1.2.3';
const commit = '0123456789abcdef0123456789abcdef01234567';

const packageEvidence = (name, dependencies) => ({
  manifest: {
    name,
    version,
    repository: { url: 'git+https://github.com/teemoto/iconkit.git' },
    dependencies,
    dist: {
      integrity: 'sha512-example',
      signatures: [{ keyid: 'example', sig: 'example' }],
      attestations: {
        provenance: { predicateType: 'https://slsa.dev/provenance/v1' },
      },
    },
  },
  metadata: { 'dist-tags': { latest: version } },
});

const evidence = () => ({
  version,
  packages: {
    '@icon-kit/core': packageEvidence('@icon-kit/core'),
    '@icon-kit/cli': packageEvidence('@icon-kit/cli', {
      '@icon-kit/core': version,
    }),
  },
  release: {
    tag_name: `v${version}`,
    target_commitish: commit,
    draft: false,
    prerelease: false,
  },
  tagReference: {
    ref: `refs/tags/v${version}`,
    object: { type: 'tag', sha: 'fedcba9876543210fedcba9876543210fedcba98' },
  },
  annotatedTag: { object: { type: 'commit', sha: commit } },
});

describe('public release evidence', () => {
  it('accepts matching npm, provenance, tag, and GitHub release evidence', () => {
    expect(verifyReleaseEvidence(evidence())).toMatchObject({
      version,
      tag: `v${version}`,
      npmDistTag: 'latest',
      commit,
    });
  });

  it('rejects mismatched package and release evidence', () => {
    const invalid = evidence();
    invalid.packages['@icon-kit/cli'].manifest.dependencies['@icon-kit/core'] =
      '1.2.2';
    invalid.release.target_commitish =
      'abcdefabcdefabcdefabcdefabcdefabcdefabcd';
    delete invalid.packages['@icon-kit/core'].manifest.dist.attestations;

    expect(() => verifyReleaseEvidence(invalid)).toThrow(
      /SLSA provenance.*matching core version.*target commit/,
    );
  });
});
