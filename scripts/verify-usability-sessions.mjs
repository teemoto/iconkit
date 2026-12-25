import { readdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const startingPoints = new Set(['svg', 'png', 'no-logo']);
const results = new Set(['pass', 'pass-with-findings', 'fail']);
const severities = new Set(['critical', 'high', 'medium', 'low']);
const findingStatuses = new Set(['open', 'fixed', 'accepted']);

const requireValue = (errors, condition, path, message = 'is required') => {
  if (!condition) errors.push(`${path} ${message}`);
};

export const validateSession = (session, filename = 'session') => {
  const errors = [];
  const prefix = `${filename}:`;
  requireValue(
    errors,
    session?.schemaVersion === 1,
    prefix,
    'schemaVersion must be 1',
  );
  requireValue(
    errors,
    typeof session?.sessionId === 'string',
    prefix,
    'sessionId is required',
  );
  requireValue(
    errors,
    /^\d{4}-\d{2}-\d{2}$/.test(session?.date ?? ''),
    prefix,
    'date must use YYYY-MM-DD',
  );
  requireValue(
    errors,
    session?.participant?.outsideProject === true,
    prefix,
    'participant must be outside the project',
  );
  for (const field of ['experience', 'operatingSystem', 'browser']) {
    requireValue(
      errors,
      typeof session?.participant?.[field] === 'string' &&
        session.participant[field].trim().length > 0,
      prefix,
      `participant.${field} is required`,
    );
  }
  requireValue(
    errors,
    startingPoints.has(session?.participant?.startingPoint),
    prefix,
    'participant.startingPoint must be svg, png, or no-logo',
  );
  requireValue(
    errors,
    Number.isInteger(session?.timing?.totalSecondsToZipAndConfig) &&
      session.timing.totalSecondsToZipAndConfig > 0,
    prefix,
    'timing.totalSecondsToZipAndConfig must be a positive integer',
  );
  requireValue(
    errors,
    session?.timing?.totalSecondsToZipAndConfig <= 300,
    prefix,
    'export must complete in 300 seconds or less',
  );
  requireValue(
    errors,
    session?.outcome?.zipDownloaded === true,
    prefix,
    'ZIP download must succeed',
  );
  requireValue(
    errors,
    session?.outcome?.configDownloaded === true,
    prefix,
    'configuration download must succeed',
  );
  requireValue(
    errors,
    session?.outcome?.completedWithoutAssistance === true,
    prefix,
    'session must complete without assistance',
  );
  requireValue(
    errors,
    session?.outcome?.blockingFailure === false,
    prefix,
    'session must have no blocking failure',
  );
  requireValue(
    errors,
    results.has(session?.outcome?.result) && session.outcome.result !== 'fail',
    prefix,
    'outcome.result must be pass or pass-with-findings',
  );
  requireValue(
    errors,
    Array.isArray(session?.friction),
    prefix,
    'friction must be an array',
  );
  requireValue(
    errors,
    Array.isArray(session?.findings),
    prefix,
    'findings must be an array',
  );

  const findings = Array.isArray(session?.findings) ? session.findings : [];
  for (const [index, finding] of findings.entries()) {
    const findingPath = `${prefix} finding ${index + 1}`;
    requireValue(
      errors,
      severities.has(finding?.severity),
      findingPath,
      'has an invalid severity',
    );
    requireValue(
      errors,
      typeof finding?.summary === 'string' && finding.summary.trim().length > 0,
      findingPath,
      'requires a summary',
    );
    requireValue(
      errors,
      typeof finding?.releaseBlocker === 'boolean',
      findingPath,
      'requires releaseBlocker',
    );
    requireValue(
      errors,
      findingStatuses.has(finding?.status),
      findingPath,
      'has an invalid status',
    );

    const mustBeFixed =
      ['critical', 'high'].includes(finding?.severity) ||
      finding?.releaseBlocker === true;
    if (mustBeFixed) {
      requireValue(
        errors,
        finding?.status === 'fixed',
        findingPath,
        'must be fixed',
      );
      requireValue(
        errors,
        finding?.retested === true,
        findingPath,
        'must be retested',
      );
    } else if (finding?.severity === 'medium') {
      requireValue(
        errors,
        ['fixed', 'accepted'].includes(finding?.status),
        findingPath,
        'requires an explicit fix-or-accept decision',
      );
    }
  }

  return errors;
};

export const verifyUsabilitySessions = async (directory) => {
  const filenames = (await readdir(directory))
    .filter(
      (filename) =>
        filename.endsWith('.json') && !filename.endsWith('.example.json'),
    )
    .sort();
  const sessions = await Promise.all(
    filenames.map(async (filename) => ({
      filename,
      record: JSON.parse(await readFile(resolve(directory, filename), 'utf8')),
    })),
  );
  const errors = [];

  if (sessions.length !== 3) {
    errors.push(
      `Expected exactly 3 session records; found ${sessions.length}.`,
    );
  }
  const identifiers = sessions.map(({ record }) => record.sessionId);
  if (new Set(identifiers).size !== identifiers.length) {
    errors.push('Session identifiers must be unique.');
  }
  for (const { filename, record } of sessions) {
    errors.push(...validateSession(record, filename));
  }

  if (errors.length > 0) {
    throw new Error(`Usability acceptance failed:\n- ${errors.join('\n- ')}`);
  }
  return sessions.map(({ filename, record }) => ({
    filename,
    sessionId: record.sessionId,
    seconds: record.timing.totalSecondsToZipAndConfig,
  }));
};

const isMain =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMain) {
  const [directory = 'docs/usability-sessions'] = process.argv
    .slice(2)
    .filter((argument) => argument !== '--');
  const sessions = await verifyUsabilitySessions(resolve(directory));
  console.log(
    `Verified 3 outside-developer sessions under five minutes: ${sessions
      .map(({ sessionId, seconds }) => `${sessionId} (${seconds}s)`)
      .join(', ')}.`,
  );
}
