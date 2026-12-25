import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPageTokens, paginateItems } from './pagination';

test('paginateItems slices accurately and clamps out-of-range pages', () => {
  const items = Array.from({ length: 18 }, (_, i) => `skin-${i + 1}`);

  const page1 = paginateItems(items, 1, 8);
  assert.equal(page1.page, 1);
  assert.equal(page1.totalPages, 3);
  assert.equal(page1.startIndex, 0);
  assert.equal(page1.endIndex, 8);
  assert.deepEqual(page1.items, ['skin-1', 'skin-2', 'skin-3', 'skin-4', 'skin-5', 'skin-6', 'skin-7', 'skin-8']);

  const page3 = paginateItems(items, 3, 8);
  assert.equal(page3.page, 3);
  assert.equal(page3.startIndex, 16);
  assert.equal(page3.endIndex, 18);
  assert.deepEqual(page3.items, ['skin-17', 'skin-18']);

  const clampedHigh = paginateItems(items, 99, 8);
  assert.equal(clampedHigh.page, 3);
  assert.deepEqual(clampedHigh.items, ['skin-17', 'skin-18']);

  const clampedLow = paginateItems(items, 0, 8);
  assert.equal(clampedLow.page, 1);

  const showAll = paginateItems(items, 2, 0);
  assert.equal(showAll.totalPages, 1);
  assert.equal(showAll.items.length, 18);
});

test('paginateItems handles empty lists cleanly', () => {
  const empty = paginateItems([], 2, 8);
  assert.equal(empty.page, 1);
  assert.equal(empty.totalPages, 1);
  assert.equal(empty.totalItems, 0);
  assert.deepEqual(empty.items, []);
});

test('buildPageTokens renders full range for small page counts and compact ellipses for large ones', () => {
  assert.deepEqual(buildPageTokens(2, 5), [1, 2, 3, 4, 5]);
  assert.deepEqual(buildPageTokens(1, 10), [1, 2, 'ellipsis-right', 10]);
  assert.deepEqual(buildPageTokens(5, 10), [
    1,
    'ellipsis-left',
    4,
    5,
    6,
    'ellipsis-right',
    10,
  ]);
  assert.deepEqual(buildPageTokens(10, 10), [1, 'ellipsis-left', 9, 10]);
});
