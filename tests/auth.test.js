process.env.DB_FILE = ':memory:';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const app = require('../backend/src/app');

let server, base;
before(() => new Promise((r) => { server = app.listen(0, () => { base = `http://localhost:${server.address().port}`; r(); }); }));
after(() => server.close());

const post = (url, body) => fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

test('login with correct password returns token', async () => {
  const res = await post('/api/auth/login', { email: 'sv01@campusfix.test', password: '123456' });
  assert.strictEqual(res.status, 200);
  const data = await res.json();
  assert.ok(data.token);
  assert.strictEqual(data.user.role, 'user');
});

test('login with wrong password returns 401', async () => {
  const res = await post('/api/auth/login', { email: 'sv01@campusfix.test', password: 'wrong' });
  assert.strictEqual(res.status, 401);
});

test('protected route without token returns 401', async () => {
  const res = await fetch(base + '/api/requests');
  assert.strictEqual(res.status, 401);
});
