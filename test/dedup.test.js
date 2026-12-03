const test = require('node:test');
const assert = require('node:assert/strict');
const { freshItems } = require('../dist/nodes/NudgeLinkTrigger/dedup.js');

const r = (id, ts) => ({ id, ts });

test('first run emits nothing and sets the baseline to the newest item', () => {
	const out = freshItems([r('b', '2026-12-01T10:00:00.000000+00:00'), r('a', '2026-12-01T09:00:00.000000+00:00')], undefined);
	assert.deepEqual(out.fresh, []);
	assert.equal(out.seen.ts, '2026-12-01T10:00:00.000000+00:00');
	assert.deepEqual(out.seen.ids, ['b']);
});

test('a new item is emitted once, and a repeat poll emits nothing', () => {
	const first = freshItems([r('a', '2026-12-01T09:00:00.000000+00:00')], undefined);
	const items = [r('c', '2026-12-01T11:00:00.000000+00:00'), r('a', '2026-12-01T09:00:00.000000+00:00')];
	const second = freshItems(items, first.seen);
	assert.deepEqual(second.fresh.map((i) => i.id), ['c']);
	const third = freshItems(items, second.seen);
	assert.deepEqual(third.fresh, []);
});

test('fresh items come oldest first', () => {
	const seen = { ts: '2026-12-01T09:00:00.000000+00:00', ids: ['a'] };
	const out = freshItems([r('z', '2026-12-01T12:00:00.000000+00:00'), r('y', '2026-12-01T10:00:00.000000+00:00')], seen);
	assert.deepEqual(out.fresh.map((i) => i.id), ['y', 'z']);
	assert.equal(out.seen.ts, '2026-12-01T12:00:00.000000+00:00');
});

test('same-timestamp ties: an unseen id is emitted, a seen id is not', () => {
	const ts = '2026-12-01T10:00:00.000000+00:00';
	const seen = { ts, ids: ['x'] };
	const out = freshItems([r('x', ts), r('w', ts)], seen);
	assert.deepEqual(out.fresh.map((i) => i.id), ['w']);
	assert.deepEqual(out.seen.ids.sort(), ['w', 'x']);
});

test('an empty poll keeps the state, and older items are not emitted', () => {
	const seen = { ts: '2026-12-01T10:00:00.000000+00:00', ids: ['b'] };
	assert.deepEqual(freshItems([], seen).seen, seen);
	const out = freshItems([r('old', '2026-12-01T08:00:00.000000+00:00')], seen);
	assert.deepEqual(out.fresh, []);
	assert.equal(out.seen, seen);
});

test('microsecond precision is respected within the same millisecond', () => {
	const seen = { ts: '2026-12-01T10:00:00.000001+00:00', ids: ['p'] };
	const out = freshItems([r('q', '2026-12-01T10:00:00.000002+00:00'), r('p', '2026-12-01T10:00:00.000001+00:00')], seen);
	assert.deepEqual(out.fresh.map((i) => i.id), ['q']);
	assert.equal(out.seen.ts, '2026-12-01T10:00:00.000002+00:00');
});
