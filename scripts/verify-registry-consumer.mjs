import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const versionPattern = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;

function fail(message) {
  throw new Error(`Registry consumer verification failed: ${message}`);
}

function run(command, args, cwd) {
  return execFileSync(command, args, {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, NO_COLOR: '1' },
  }).trim();
}

export function verifyRegistryConsumer(version) {
  if (!versionPattern.test(version ?? ''))
    fail('provide a valid release version.');

  const root = mkdtempSync(join(tmpdir(), 'iconkit-registry-consumer-'));
  const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';

  try {
    writeFileSync(
      join(root, 'package.json'),
      JSON.stringify({ private: true, type: 'module' }),
    );
    writeFileSync(
      join(root, 'logo.svg'),
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill="#2563eb" d="M8 8h48v48H8z"/></svg>',
    );

    execFileSync(
      npm,
      [
        'install',
        '--ignore-scripts',
        '--no-audit',
        '--no-fund',
        '--package-lock=false',
        `@icon-kit/core@${version}`,
        `@icon-kit/cli@${version}`,
      ],
      { cwd: root, stdio: 'inherit' },
    );

    const corePackage = JSON.parse(
      readFileSync(join(root, 'node_modules/@icon-kit/core/package.json')),
    );
    const cliPackage = JSON.parse(
      readFileSync(join(root, 'node_modules/@icon-kit/cli/package.json')),
    );
    if (corePackage.version !== version || cliPackage.version !== version)
      fail('installed package versions do not match the release.');
    if (cliPackage.dependencies?.['@icon-kit/core'] !== version)
      fail('the installed CLI does not require the exact core version.');

    const corePath = join(root, 'node_modules/@icon-kit/core/dist/index.js');
    const cliPath = join(root, 'node_modules/@icon-kit/cli/bin/iconkit.js');
    const coreUrl = pathToFileURL(corePath).href;
    const presets = JSON.parse(
      run(
        process.execPath,
        [
          '--input-type=module',
          '--eval',
          `import('${coreUrl}').then(({listPresets}) => console.log(JSON.stringify(listPresets())))`,
        ],
        root,
      ),
    );
    if (presets.length !== 5)
      fail(`expected 5 presets, received ${presets.length}.`);

    if (run(process.execPath, [cliPath, '--version'], root) !== version)
      fail('CLI version output does not match the release.');

    const report = JSON.parse(
      run(
        process.execPath,
        [
          cliPath,
          'generate',
          '--source',
          'logo.svg',
          '--out',
          'assets',
          '--zip',
          '--json',
        ],
        root,
      ),
    );
    if (!report.valid || report.files.length !== 60)
      fail(`expected a valid 60-file bundle, received ${report.files.length}.`);

    for (const path of [
      'assets/iconkit.config.json',
      'assets/iconkit.manifest.json',
      'assets/iconkit.zip',
    ])
      readFileSync(join(root, path));
    const signature = readFileSync(join(root, 'assets/iconkit.zip')).subarray(
      0,
      4,
    );
    if (signature.toString('hex') !== '504b0304')
      fail('generated ZIP has an invalid signature.');

    console.log(
      `Clean registry consumer verified @icon-kit/core and @icon-kit/cli ${version}.`,
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  verifyRegistryConsumer(process.argv[2]);
