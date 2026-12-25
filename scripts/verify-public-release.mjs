import { pathToFileURL } from 'node:url';

const repository = 'teemoto/iconkit';
const packageNames = ['@icon-kit/core', '@icon-kit/cli'];
const provenancePredicate = 'https://slsa.dev/provenance/v1';

const fail = (failures, condition, message) => {
  if (!condition) failures.push(message);
};

export const verifyReleaseEvidence = ({
  version,
  packages,
  release,
  tagReference,
  annotatedTag,
}) => {
  const failures = [];
  const tag = `v${version}`;
  const prerelease = version.includes('-');
  const npmDistTag = prerelease ? 'alpha' : 'latest';

  for (const packageName of packageNames) {
    const evidence = packages[packageName];
    fail(
      failures,
      evidence?.manifest?.name === packageName,
      `${packageName} name`,
    );
    fail(
      failures,
      evidence?.manifest?.version === version,
      `${packageName} version`,
    );
    fail(
      failures,
      evidence?.metadata?.['dist-tags']?.[npmDistTag] === version,
      `${packageName} ${npmDistTag} dist-tag`,
    );
    fail(
      failures,
      evidence?.manifest?.repository?.url ===
        'git+https://github.com/teemoto/iconkit.git',
      `${packageName} repository`,
    );
    fail(
      failures,
      evidence?.manifest?.dist?.integrity?.startsWith('sha512-'),
      `${packageName} registry integrity`,
    );
    fail(
      failures,
      evidence?.manifest?.dist?.signatures?.length > 0,
      `${packageName} registry signature`,
    );
    fail(
      failures,
      evidence?.manifest?.dist?.attestations?.provenance?.predicateType ===
        provenancePredicate,
      `${packageName} SLSA provenance`,
    );
  }

  fail(
    failures,
    packages['@icon-kit/cli']?.manifest?.dependencies?.['@icon-kit/core'] ===
      version,
    'CLI dependency on matching core version',
  );
  fail(failures, release?.tag_name === tag, 'GitHub release tag');
  fail(
    failures,
    release?.draft === false,
    'GitHub release must not be a draft',
  );
  fail(
    failures,
    release?.prerelease === prerelease,
    'GitHub release prerelease state',
  );
  fail(failures, tagReference?.ref === `refs/tags/${tag}`, 'Git tag reference');

  const tagCommit =
    tagReference?.object?.type === 'commit'
      ? tagReference.object.sha
      : annotatedTag?.object?.type === 'commit'
        ? annotatedTag.object.sha
        : undefined;
  fail(failures, /^[a-f\d]{40}$/i.test(tagCommit ?? ''), 'Git tag commit');
  fail(
    failures,
    release?.target_commitish === tagCommit,
    'GitHub release target commit',
  );

  if (failures.length > 0) {
    throw new Error(
      `Public release evidence failed: ${failures.join(', ')} did not match.`,
    );
  }

  return {
    version,
    tag,
    npmDistTag,
    commit: tagCommit,
    packages: packageNames,
  };
};

const fetchJson = async (url) => {
  const response = await fetch(url, {
    headers: {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'iconkit-release-verifier',
    },
  });
  if (!response.ok) {
    throw new Error(`${url} returned HTTP ${response.status}.`);
  }
  return response.json();
};

export const fetchReleaseEvidence = async (version) => {
  const encodedPackages = Object.fromEntries(
    packageNames.map((name) => [name, encodeURIComponent(name)]),
  );
  const tag = `v${version}`;
  const [
    coreManifest,
    coreMetadata,
    cliManifest,
    cliMetadata,
    release,
    tagReference,
  ] = await Promise.all([
    fetchJson(
      `https://registry.npmjs.org/${encodedPackages['@icon-kit/core']}/${version}`,
    ),
    fetchJson(
      `https://registry.npmjs.org/${encodedPackages['@icon-kit/core']}`,
    ),
    fetchJson(
      `https://registry.npmjs.org/${encodedPackages['@icon-kit/cli']}/${version}`,
    ),
    fetchJson(`https://registry.npmjs.org/${encodedPackages['@icon-kit/cli']}`),
    fetchJson(
      `https://api.github.com/repos/${repository}/releases/tags/${tag}`,
    ),
    fetchJson(`https://api.github.com/repos/${repository}/git/ref/tags/${tag}`),
  ]);

  const annotatedTag =
    tagReference.object?.type === 'tag'
      ? await fetchJson(tagReference.object.url)
      : undefined;

  return {
    version,
    packages: {
      '@icon-kit/core': { manifest: coreManifest, metadata: coreMetadata },
      '@icon-kit/cli': { manifest: cliManifest, metadata: cliMetadata },
    },
    release,
    tagReference,
    annotatedTag,
  };
};

const isMain =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMain) {
  const [version] = process.argv
    .slice(2)
    .filter((argument) => argument !== '--');
  if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(version ?? '')) {
    throw new Error('Provide a release version such as 0.1.0-alpha.1.');
  }
  const result = verifyReleaseEvidence(await fetchReleaseEvidence(version));
  console.log(
    `Verified ${result.tag} at ${result.commit}: ${result.packages.join(', ')} use the ${result.npmDistTag} channel with registry signatures and SLSA provenance.`,
  );
}
