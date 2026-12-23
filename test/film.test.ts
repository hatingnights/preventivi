import test from 'node:test';
import assert from 'node:assert/strict';
import { assembled, chapterAt, imprinted, range, stampHeight, track } from '../lib/film.ts';

test('range is how far the scroll is inside a stretch of the film', () => {
  assert.equal(range(0.1, 0.2, 0.4), 0);
  assert.equal(range(0.3, 0.2, 0.4).toFixed(3), '0.500');
  assert.equal(range(0.9, 0.2, 0.4), 1);
});

test('a track glides between its keys and holds at both ends', () => {
  const keys = [{ at: 0.2, to: [0, 10] }, { at: 0.6, to: [4, 0] }];
  assert.deepEqual(track(keys, 0), [0, 10]);
  assert.deepEqual(track(keys, 0.4), [2, 5]);
  assert.deepEqual(track(keys, 1), [4, 0]);
});

test('a track starts and arrives softly', () => {
  const keys = [{ at: 0, to: [0] }, { at: 1, to: [1] }];
  assert.ok(track(keys, 0.1)[0] < 0.1);
  assert.ok(track(keys, 0.9)[0] > 0.9);
});

test('a piece of the quote leaves the sheet and comes back', () => {
  const times = { leave: [0.1, 0.2], back: [0.5, 0.6] } as const;
  assert.equal(assembled(0.05, times), 1);
  assert.equal(assembled(0.3, times), 0);
  assert.equal(assembled(0.7, times), 1);
});

test('the stamp waits above, hits the sheet, then lifts and stays clear', () => {
  assert.equal(stampHeight(0.5), 1);
  assert.equal(stampHeight(0.88), 0);
  assert.ok(stampHeight(0.84) > 0 && stampHeight(0.84) < 1);
  assert.ok(stampHeight(1) > 0.3);
  assert.equal(imprinted(0.87), false);
  assert.equal(imprinted(0.88), true);
});

test('each part of the scroll belongs to one chapter', () => {
  assert.deepEqual([0, 0.2, 0.45, 0.7, 0.9, 1].map(chapterAt), [0, 1, 2, 3, 4, 4]);
});
