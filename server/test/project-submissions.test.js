import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeProjectUrl } from '../src/project-submissions.js';

test('normalizes valid GitHub repository URLs', () => {
  assert.equal(normalizeProjectUrl('github', 'https://github.com/hacknova/team/'), 'https://github.com/hacknova/team/');
});

test('rejects GitHub URLs that are not repository pages', () => {
  for (const url of ['https://github.com/', 'https://github.com/hacknova', 'https://example.com/hacknova/team', 'http://github.com/hacknova/team']) {
    assert.throws(() => normalizeProjectUrl('github', url), { status: 400 });
  }
});

test('accepts HTTP or HTTPS deployment URLs and rejects other schemes', () => {
  assert.equal(normalizeProjectUrl('deployment', 'https://team.example/app'), 'https://team.example/app');
  assert.throws(() => normalizeProjectUrl('deployment', 'javascript:alert(1)'), { status: 400 });
});
