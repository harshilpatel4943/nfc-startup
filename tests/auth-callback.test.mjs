import assert from 'node:assert/strict';
import { test } from 'node:test';

globalThis.window = { location: { href: 'http://localhost:5174/' } };
const apps = [
  ['restaurant', await import('../src/lib/authCallback.ts')],
  ['operator', await import('../../Trianox/src/authCallback.js')],
];

for (const [name, { readAuthCallback }] of apps) {
  test(`${name}: expired links at the site root open recovery`, () => {
    const callback = readAuthCallback('http://localhost:5174/#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired&sb=');
    assert.equal(callback.isCallback, true);
    assert.match(callback.error, /expired or has already been used/);
  });
  test(`${name}: successful recovery and invite callbacks open password setup`, () => {
    for (const type of ['recovery', 'invite']) {
      const callback = readAuthCallback(`http://localhost:5174/#access_token=test-placeholder&refresh_token=test-placeholder&type=${type}`);
      assert.equal(callback.isCallback, true);
      assert.equal(callback.error, '');
    }
  });
  test(`${name}: query callbacks and errors are recognized`, () => {
    assert.equal(readAuthCallback('http://localhost:5174/?code=test-placeholder').isCallback, true);
    assert.match(readAuthCallback('http://localhost:5174/auth?error=access_denied').error, /could not be verified/);
  });
  test(`${name}: guest table links and operator hash routes remain normal pages`, () => {
    for (const route of ['/?restaurant=the-cave&table=1&token=test-placeholder', '/#/admin', '/#/admin/restaurants']) {
      assert.equal(readAuthCallback('http://localhost:5174' + route).isCallback, false);
    }
  });
}

test('restaurant reset stays on the requesting host and preserves restaurant', () => {
  assert.equal(apps[0][1].passwordResetRedirect('http://localhost:5174', 'the-cave'), 'http://localhost:5174/auth?restaurant=the-cave');
  assert.equal(apps[0][1].passwordResetRedirect('http://127.0.0.1:5174', 'branch & cafe'), 'http://127.0.0.1:5174/auth?restaurant=branch+%26+cafe');
});

test('operator reset goes to its own password setup page', () => {
  assert.equal(apps[1][1].passwordResetRedirect('http://localhost:5173'), 'http://localhost:5173/auth');
});
