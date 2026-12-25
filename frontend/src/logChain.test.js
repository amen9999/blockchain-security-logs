import { expect, test } from 'vitest';
import logs from './__fixtures__/logs.json'; // Real output of the contract on a local node.
import { verifyLogs } from './logChain';

test('accepts the logs stored by the contract', () => {
  expect(verifyLogs(logs)).toEqual([true, true, true, true]);
});

test('rejects a changed log and every log after it', () => {
  const changed = logs.map((log, i) => (i === 1 ? { ...log, details: 'edited' } : log));
  expect(verifyLogs(changed)).toEqual([true, false, false, false]);
});

test('detects a removed log', () => {
  expect(verifyLogs(logs.filter((_, i) => i !== 1))).toEqual([true, false, false]);
});
