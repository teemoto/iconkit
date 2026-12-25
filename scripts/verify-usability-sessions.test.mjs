import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { verifyUsabilitySessions } from './verify-usability-sessions.mjs';

const temporaryDirectories = [];
const passingSession = (sessionId, seconds = 240) => ({
  schemaVersion: 1,
  sessionId,
  date: '2026-12-25',
  participant: {
    outsideProject: true,
    experience: 'Frontend developer',
    operatingSystem: 'Example OS',
    browser: 'Example Browser',
    startingPoint: 'svg',
  },
  timing: { totalSecondsToZipAndConfig: seconds },
  outcome: {
    zipDownloaded: true,
    configDownloaded: true,
    completedWithoutAssistance: true,
    blockingFailure: false,
    result: 'pass',
  },
  friction: [],
  findings: [],
});

const fixture = async (records) => {
  const directory = await mkdtemp(join(tmpdir(), 'iconkit-usability-test-'));
  temporaryDirectories.push(directory);
  await Promise.all(
    records.map((record, index) =>
      writeFile(
        join(directory, `session-${index + 1}.json`),
        JSON.stringify(record),
      ),
    ),
  );
  return directory;
};

afterEach(async () => {
  await Promise.all(
    temporaryDirectories
      .splice(0)
      .map((directory) => rm(directory, { recursive: true, force: true })),
  );
});

describe('usability acceptance', () => {
  it('accepts exactly three independent sessions under five minutes', async () => {
    const directory = await fixture([
      passingSession('participant-a', 180),
      passingSession('participant-b', 240),
      passingSession('participant-c', 300),
    ]);
    await expect(verifyUsabilitySessions(directory)).resolves.toHaveLength(3);
  });

  it('rejects slow sessions and unresolved high-severity findings', async () => {
    const slow = passingSession('participant-b', 301);
    const blocked = passingSession('participant-c');
    blocked.outcome.result = 'pass-with-findings';
    blocked.findings.push({
      severity: 'high',
      summary: 'Needed facilitator help to find export.',
      releaseBlocker: true,
      status: 'open',
      retested: false,
    });
    const directory = await fixture([
      passingSession('participant-a'),
      slow,
      blocked,
    ]);

    await expect(verifyUsabilitySessions(directory)).rejects.toThrow(
      /300 seconds or less.*must be fixed.*must be retested/s,
    );
  });
});
