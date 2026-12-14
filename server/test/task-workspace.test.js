const assert = require('node:assert/strict');
const { test } = require('node:test');
const prisma = require('../utils/prisma');
const { getTask, updateTask } = require('../controllers/task.controller');

function mockTaskMethod(t, method, value) {
    const delegate = prisma.task;
    const original = delegate[method];
    const action = t.mock.fn(async () => value);
    delegate[method] = action;
    t.after(() => { delegate[method] = original; });
    return action;
}

function response() {
    return {
        statusCode: 200,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(body) {
            this.body = body;
            return this;
        }
    };
}

const params = { id: 'task-1' };
const staff = { id: 'staff-1', role: 'STAFF' };
const admin = { id: 'admin-1', role: 'ADMIN' };
const staffScope = { id: params.id, assignees: { some: { id: staff.id } } };

test('staff task details use the assignment scope and only expose basic person fields', async t => {
    const find = mockTaskMethod(t, 'findUnique', null);
    const result = response();
    await getTask({ params, user: staff }, result);

    assert.equal(result.statusCode, 404);
    const [query] = find.mock.calls[0].arguments;
    assert.deepEqual(query.where, staffScope);
    assert.deepEqual(query.include.assignees.select, { id: true, name: true });
    assert.deepEqual(query.include.comments.include.user.select, { id: true, name: true });
});

test('staff can update the status of an assigned task through a scoped write', async t => {
    const update = mockTaskMethod(t, 'update', { id: params.id, status: 'IN_PROGRESS' });
    const result = response();
    await updateTask({ params, user: staff, body: { status: 'IN_PROGRESS' } }, result);

    assert.equal(result.statusCode, 200);
    const [query] = update.mock.calls[0].arguments;
    assert.deepEqual(query.where, staffScope);
    assert.deepEqual(query.data, { status: 'IN_PROGRESS' });

    const edit = response();
    await updateTask({ params, user: staff, body: { title: 'New title' } }, edit);
    assert.equal(edit.statusCode, 403);
    assert.equal(update.mock.callCount(), 1);
});

test('admins can clear assignments and dates without modifying other fields', async t => {
    const update = mockTaskMethod(t, 'update', { id: params.id });
    const result = response();
    await updateTask({ params, user: admin, body: { dueDate: null, assigneeIds: [] } }, result);

    assert.equal(result.statusCode, 200);
    const [query] = update.mock.calls[0].arguments;
    assert.deepEqual(query.data, { dueDate: null, assignees: { set: [] } });

    const invalid = response();
    await updateTask({ params, user: admin, body: { dueDate: '2026-02-30' } }, invalid);
    assert.equal(invalid.statusCode, 400);
    assert.equal(update.mock.callCount(), 1);
});
