// The demo back end keeps everything in the browser. These tests give it a
// stand-in for the browser's storage and check it behaves like the real database.
import { test, describe, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { connect } from '../store-local.js';

const tick = () => new Promise((done) => setTimeout(done, 0));

beforeEach(() => {
  const data = new Map();
  globalThis.localStorage = {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: (k) => data.delete(k),
  };
  globalThis.window = { addEventListener() {} };
});

describe('demo account', () => {
  test('a first visit gets an id, and keeps it next time', async () => {
    const first = await connect();
    const second = await connect();
    assert.match(first.account.uid, /^demo-/);
    assert.equal(second.account.uid, first.account.uid);
  });

  test('the demo person is Alex unless a name is saved', async () => {
    assert.equal((await connect()).account.name, 'Alex');
    localStorage.setItem('potluck-demo-name', 'Nicole');
    assert.equal((await connect()).account.name, 'Nicole');
  });

  test('anyone can start a potluck in demo mode', async () => {
    assert.equal(await (await connect()).account.canHost(), true);
  });
});

describe('demo database', () => {
  test('what is saved can be read back by a watcher', async () => {
    const { db } = await connect();
    await db.set('potlucks/abc/meta', { name: 'Family Christmas Potluck' });
    let seen;
    db.watch('potlucks/abc/meta', (v) => { seen = v; });
    await tick();
    assert.deepEqual(seen, { name: 'Family Christmas Potluck' });
  });

  test('a watcher on nothing gets null', async () => {
    const { db } = await connect();
    let seen = 'unset';
    db.watch('potlucks/nope/meta', (v) => { seen = v; });
    await tick();
    assert.equal(seen, null);
  });

  test('watchers hear about later changes', async () => {
    const { db } = await connect();
    const seen = [];
    db.watch('potlucks/abc/members', (v) => seen.push(v));
    await tick();
    await db.set('potlucks/abc/members/uid-damian', { name: 'Damian' });
    assert.deepEqual(seen.at(-1), { 'uid-damian': { name: 'Damian' } });
  });

  test('update keeps the fields it was not given', async () => {
    const { db } = await connect();
    await db.set('potlucks/abc/members/uid-dolly', { name: 'Dolly', rsvp: 'yes' });
    await db.update('potlucks/abc/members/uid-dolly', { group: 'ysons' });
    let seen;
    db.watch('potlucks/abc/members/uid-dolly', (v) => { seen = v; });
    await tick();
    assert.deepEqual(seen, { name: 'Dolly', rsvp: 'yes', group: 'ysons' });
  });

  test('a null inside an update removes that field', async () => {
    const { db } = await connect();
    await db.set('potlucks/abc/meta', { name: 'Potluck', host: 'uid-fernando', hostName: 'Marianne' });
    await db.update('potlucks/abc/meta', { host: null, hostName: null });
    let seen;
    db.watch('potlucks/abc/meta', (v) => { seen = v; });
    await tick();
    assert.deepEqual(seen, { name: 'Potluck' });
  });

  test('setting null deletes', async () => {
    const { db } = await connect();
    await db.set('potlucks/abc/guests/g1', { name: 'Marianne', size: 1, by: 'uid-nicole' });
    await db.set('potlucks/abc/guests/g1', null);
    let seen = 'unset';
    db.watch('potlucks/abc/guests/g1', (v) => { seen = v; });
    await tick();
    assert.equal(seen, null);
  });

  test('add gives each new entry its own id', async () => {
    const { db } = await connect();
    await db.add('potlucks/abc/dishes', { dish: 'Lumpia', uid: 'uid-fernando' });
    await db.add('potlucks/abc/dishes', { dish: 'Pancit', uid: 'uid-kristopher' });
    let seen;
    db.watch('potlucks/abc/dishes', (v) => { seen = v; });
    await tick();
    assert.deepEqual(Object.values(seen).map((d) => d.dish).sort(), ['Lumpia', 'Pancit']);
  });

  test('saved data survives a reload', async () => {
    const before = await connect();
    await before.db.set('potlucks/abc/meta', { name: 'Potluck' });
    const after = await connect();
    let seen;
    after.db.watch('potlucks/abc/meta', (v) => { seen = v; });
    await tick();
    assert.deepEqual(seen, { name: 'Potluck' });
  });

  test('damaged saved data starts fresh instead of crashing', async () => {
    localStorage.setItem('potluck-demo', '{not json');
    const { db } = await connect();
    let seen = 'unset';
    db.watch('potlucks', (v) => { seen = v; });
    await tick();
    assert.equal(seen, null);
  });

  test('stamp is the time now', async () => {
    const { db } = await connect();
    assert.ok(Math.abs(db.stamp() - Date.now()) < 1000);
  });
});
