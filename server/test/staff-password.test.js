const assert = require('node:assert/strict');
const { test } = require('node:test');
const bcrypt = require('bcryptjs');
const prisma = require('../utils/prisma');
const { updateStaff } = require('../controllers/user.controller');

function mockUpdate(t, implementation) {
    const delegate = prisma.user;
    const originalUpdate = delegate.update;
    const update = t.mock.fn(implementation);
    delegate.update = update;
    t.after(() => { delegate.update = originalUpdate; });
    return update;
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

test('staff updates hash the new password and select only profile fields', async t => {
    const staff = { id: 'staff-1', name: 'Alex Morgan' };
    const update = mockUpdate(t, async () => staff);
    const password = ' replacement passphrase ';
    const res = response();

    await updateStaff({ params: { id: staff.id }, body: { name: staff.name, password } }, res);

    assert.equal(res.statusCode, 200);
    assert.equal(update.mock.callCount(), 1);
    const [query] = update.mock.calls[0].arguments;
    assert.deepEqual(query.where, { id: staff.id });
    assert.equal(query.data.name, staff.name);
    assert.notEqual(query.data.password, password);
    assert.equal(await bcrypt.compare(password, query.data.password), true);
    assert.equal(await bcrypt.compare(password.trim(), query.data.password), false);
    assert.equal(query.select.password, undefined);
    assert.deepEqual(res.body, staff);
});

test('staff profile and status edits can omit a password', async t => {
    const update = mockUpdate(t, async () => ({ id: 'staff-1' }));
    const res = response();

    await updateStaff({ params: { id: 'staff-1' }, body: { status: 'INACTIVE' } }, res);

    assert.equal(res.statusCode, 200);
    assert.equal(update.mock.callCount(), 1);
    const [query] = update.mock.calls[0].arguments;
    assert.equal(query.data.status, 'INACTIVE');
    assert.equal(Object.hasOwn(query.data, 'password'), false);
});

test('an invalid replacement password prevents any profile changes', async t => {
    const update = mockUpdate(t, async () => ({ id: 'staff-1' }));

    for (const password of [null, 42, '', '  ', 'é'.repeat(37)]) {
        const res = response();
        await updateStaff({ params: { id: 'staff-1' }, body: { name: 'Updated', password } }, res);
        assert.equal(res.statusCode, 400);
    }

    assert.equal(update.mock.callCount(), 0);
});
