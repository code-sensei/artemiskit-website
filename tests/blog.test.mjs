import test from 'node:test';
import assert from 'node:assert/strict';
import { isPublished } from '../src/lib/blog-meta.mjs';

const now = new Date('2026-12-14T07:00:00Z');

test('a post appears on its date, not before', () => {
  assert.equal(isPublished({ pubDate: new Date('2026-12-14') }, { now }), true);
  assert.equal(isPublished({ pubDate: new Date('2026-12-15') }, { now }), false);
});

test('previews include scheduled posts but never drafts', () => {
  const scheduled = { pubDate: new Date('2026-12-15') };
  assert.equal(isPublished(scheduled, { now, includeScheduled: true }), true);
  assert.equal(isPublished({ ...scheduled, draft: true }, { now, includeScheduled: true }), false);
});
