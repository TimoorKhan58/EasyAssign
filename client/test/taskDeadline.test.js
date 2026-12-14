import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getTaskDeadline } from '../src/utils/taskDeadline.js';

const today = new Date(2026, 2, 7, 23, 55);

const pendingTask = dueDate => ({ status: 'PENDING', dueDate });

test('keeps a stored calendar date due today through the local end of day', () => {
    assert.deepEqual(getTaskDeadline(pendingTask('2026-03-07T00:00:00.000Z'), today), {
        date: '2026-03-07',
        status: 'today',
    });
    assert.equal(
        getTaskDeadline(pendingTask('2026-03-07T00:00:00.000Z'), new Date(2026, 2, 8, 0, 1)).status,
        'overdue',
    );
});

test('counts the next seven calendar days across a daylight-saving change', () => {
    assert.equal(getTaskDeadline(pendingTask('2026-03-08T00:00:00.000Z'), today).status, 'upcoming');
    assert.equal(getTaskDeadline(pendingTask('2026-03-14T00:00:00.000Z'), today).status, 'upcoming');
    assert.equal(getTaskDeadline(pendingTask('2026-03-15T00:00:00.000Z'), today).status, 'scheduled');
});

test('keeps completed deadlines visible without flagging them as overdue or upcoming', () => {
    for (const dueDate of ['2026-03-06', '2026-03-07', '2026-03-08']) {
        assert.deepEqual(getTaskDeadline({ status: 'COMPLETED', dueDate }, today), {
            date: dueDate,
            status: 'scheduled',
        });
    }
});

test('handles undated tasks and invalid stored dates', () => {
    for (const dueDate of [undefined, null, 'invalid']) {
        assert.deepEqual(getTaskDeadline(pendingTask(dueDate), today), { date: null, status: 'none' });
    }
});
