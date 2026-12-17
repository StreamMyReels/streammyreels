import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createDownloadSchema } from '../src/index.ts';

test('accepts http and https URLs', () => {
  for (const url of ['https://example.com/v?id=1', 'http://example.com']) {
    assert.ok(createDownloadSchema.safeParse({ url }).success, url);
  }
});

test('rejects option-like strings and other protocols', () => {
  for (const url of ['--exec=id', '-o/tmp/x', 'file:///etc/passwd', '']) {
    assert.ok(!createDownloadSchema.safeParse({ url }).success, url);
  }
});
