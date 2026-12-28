import type { Diagnostic, IconKitConfig, ValidationResult } from './index.js';
import { CURRENT_CONFIG_VERSION, validateConfig } from './config.js';

type ConfigObject = Readonly<Record<string, unknown>>;
type ConfigMigrator = (input: ConfigObject) => ConfigObject;

const migrations = new Map<number, ConfigMigrator>([
  [
    1,
    (input) => ({
      ...input,
      version: 2,
      layers: [{ version: 1, id: 'mark', type: 'mark' }],
    }),
  ],
]);

function failure(
  code: string,
  message: string,
  receivedVersion: number,
): ValidationResult<never> {
  const diagnostic: Diagnostic = {
    severity: 'error',
    code,
    path: ['version'],
    message,
    suggestion:
      'Use a supported IconKit release to migrate this config, then try again.',
    details: { receivedVersion, currentVersion: CURRENT_CONFIG_VERSION },
  };
  return { valid: false, diagnostics: [diagnostic] };
}

/**
 * Migrates saved config JSON through every sequential schema version, then
 * applies strict current-version validation. Version 1 gains the explicit
 * identity mark layer used by version 2; its rendering inputs are unchanged.
 */
export function migrateConfig(input: unknown): ValidationResult<IconKitConfig> {
  if (!input || typeof input !== 'object' || Array.isArray(input))
    return validateConfig(input);
  const receivedVersion = (input as Record<string, unknown>).version;
  if (!Number.isInteger(receivedVersion)) return validateConfig(input);
  const sourceVersion = receivedVersion as number;
  if (sourceVersion === 1 && Object.hasOwn(input, 'layers'))
    return {
      valid: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'CONFIG_INVALID',
          path: ['layers'],
          message: 'Version 1 configs cannot define layers.',
        },
      ],
    };
  if (sourceVersion > CURRENT_CONFIG_VERSION)
    return failure(
      'CONFIG_VERSION_NEWER',
      `Config version ${sourceVersion} is newer than the supported version ${CURRENT_CONFIG_VERSION}.`,
      sourceVersion,
    );

  let candidate = structuredClone(input) as ConfigObject;
  let version = sourceVersion;
  while (version < CURRENT_CONFIG_VERSION) {
    const migrate = migrations.get(version);
    if (!migrate)
      return failure(
        'CONFIG_MIGRATION_UNAVAILABLE',
        `No migration is available from config version ${version}.`,
        sourceVersion,
      );
    candidate = migrate(candidate);
    version += 1;
  }

  const result = validateConfig(candidate);
  if (!result.value || sourceVersion === CURRENT_CONFIG_VERSION) return result;
  return {
    ...result,
    diagnostics: [
      ...result.diagnostics,
      {
        severity: 'info',
        code: 'CONFIG_MIGRATED',
        message: `Migrated config version ${sourceVersion} to version ${CURRENT_CONFIG_VERSION}.`,
        suggestion: 'Save the migrated config to keep it current.',
        details: {
          sourceVersion,
          currentVersion: CURRENT_CONFIG_VERSION,
        },
      },
    ],
  };
}
