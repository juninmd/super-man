import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CELL, layoutGrid } from '../src/lib/lifeGrid.ts';

test('every week fits inside the grid, on phone and desktop widths', () => {
  for (const width of [6, 250, 316, 990]) {
    const { height, position } = layoutGrid(4174, width);
    for (let week = 0; week < 4174; week++) {
      const { x, y } = position(week);
      assert.ok(x >= 0 && x + CELL <= width && y >= 0 && y + CELL <= height, `week ${week} leaves a ${width}px grid`);
    }
  }
});

test('fills each row before the next and centers a short last row', () => {
  const { columns, height, position } = layoutGrid(7, 26);
  assert.equal(columns, 3);
  assert.equal(height, 26);
  assert.deepEqual(position(2), { x: 20, y: 0 });
  assert.deepEqual(position(3), { x: 0, y: 10 });
  assert.deepEqual(position(6), { x: 10, y: 20 });
});
