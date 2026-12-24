// The database rules can only be fully tested against Firebase itself. These
// checks catch the slips that would otherwise only show up after publishing.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const text = readFileSync(new URL('../database.rules.json', import.meta.url), 'utf8');
const rules = JSON.parse(text).rules;
const potluck = rules.potlucks.$code;

// Every rule expression in the file, with where it sits.
function expressions(node, path = []) {
  return Object.entries(node).flatMap(([key, value]) => (typeof value === 'string'
    ? [[[...path, key].join('/'), value]]
    : typeof value === 'object' && value ? expressions(value, [...path, key]) : []));
}
const all = expressions(rules);

describe('database rules', () => {
  test('nothing is open at the top', () => {
    assert.equal(rules['.read'], undefined);
    assert.equal(rules['.write'], undefined);
  });

  test('every expression has balanced brackets', () => {
    for (const [where, rule] of all) {
      assert.equal(rule.split('(').length, rule.split(')').length, where);
    }
  });

  test('every read and write asks for a verified Google sign-in', () => {
    for (const [where, rule] of all.filter(([w]) => /\.(read|write)$/.test(w))) {
      assert.match(rule, /auth != null/, where);
      assert.match(rule, /sign_in_provider === 'google\.com'/, where);
      assert.match(rule, /email_verified === true/, where);
    }
  });

  test('nobody can change the list of who may start a potluck from the site', () => {
    assert.equal(rules.hosts.$key['.write'], false);
  });

  test('people can only look up their own entry on that list', () => {
    assert.match(rules.hosts.$key['.read'], /\$key === auth\.token\.email/);
  });

  test('a potluck has the parts the site saves', () => {
    for (const part of ['meta', 'members', 'dishes', 'groups', 'guests']) assert.ok(potluck[part], part);
  });

  test('starting a potluck needs an entry on the hosts list', () => {
    assert.match(potluck.meta['.write'], /root\.child\('hosts'\)/);
  });

  test('the admin of a potluck can never be changed', () => {
    assert.match(potluck.meta['.write'], /newData\.child\('uid'\)\.val\(\) === auth\.uid/);
    assert.match(potluck.meta['.write'], /data\.child\('uid'\)\.val\(\) === auth\.uid/);
  });

  test('co-hosts cannot write who the host or co-hosts are', () => {
    for (const field of ['uid', 'host', 'hostName', 'cohosts', 'createdAt']) {
      assert.equal(potluck.meta[field]['.write'], undefined, field);
    }
  });

  test('the picked host has to be someone who has joined', () => {
    assert.match(potluck.meta.host['.validate'], /child\('members'\)\.child\(newData\.val\(\)\)\.exists\(\)/);
  });

  test('unknown fields are refused', () => {
    assert.equal(potluck.meta.$other['.validate'], false);
    assert.equal(potluck.guests.$gid.$other['.validate'], false);
    assert.equal(potluck.groups.$gid.$other['.validate'], false);
  });

  test('only people running the potluck can add someone by name', () => {
    const rule = potluck.guests.$gid['.write'];
    assert.match(rule, /child\('uid'\)\.val\(\) === auth\.uid/);
    assert.match(rule, /child\('cohosts'\)\.child\(auth\.uid\)\.val\(\) === true/);
  });

  test('a person added by name needs a name, a size and who added them', () => {
    assert.match(potluck.guests.$gid['.validate'], /hasChildren\(\['name', 'size', 'by'\]\)/);
    assert.match(potluck.guests.$gid.size['.validate'], /<= 30/);
  });

  test('the file holds no email address or key', () => {
    assert.doesNotMatch(text, /@[a-z0-9-]+[.,](com|org|net)/i);
    assert.doesNotMatch(text, /AIza[0-9A-Za-z_-]{20,}/);
  });
});
