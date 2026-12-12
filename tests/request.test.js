process.env.DB_FILE = ':memory:';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const app = require('../backend/src/app');

let server, base;
const tokens = {};
before(async () => {
  await new Promise((r) => { server = app.listen(0, () => { base = `http://localhost:${server.address().port}`; r(); }); });
  for (const [k, email] of Object.entries({ user: 'sv01@campusfix.test', other: 'gv01@campusfix.test', manager: 'manager@campusfix.test', tech: 'tech1@campusfix.test' })) {
    const res = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: '123456' }) });
    tokens[k] = (await res.json()).token;
  }
});
after(() => server.close());

const call = (method, url, who, body) => fetch(base + url, {
  method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens[who]}` },
  body: body ? JSON.stringify(body) : undefined,
});

let id;
test('user creates a request (validation + success)', async () => {
  const bad = await call('POST', '/api/requests', 'user', { title: 'x' });
  assert.strictEqual(bad.status, 400);
  const fd = new FormData();
  Object.entries({ title: 'Quat tran hong', description: 'Quat tran keu to va khong quay', location: 'Phong A3-101', category: 'electric', priority: 'high' }).forEach(([k, v]) => fd.append(k, v));
  const ok = await fetch(base + '/api/requests', { method: 'POST', headers: { Authorization: `Bearer ${tokens.user}` }, body: fd });
  assert.strictEqual(ok.status, 201);
  const data = await ok.json();
  assert.strictEqual(data.status, 'New');
  id = data.id;
});

test('user cannot assign (403), manager can', async () => {
  assert.strictEqual((await call('PATCH', `/api/requests/${id}/assign`, 'user', { technicianId: 4 })).status, 403);
  const ok = await call('PATCH', `/api/requests/${id}/assign`, 'manager', { technicianId: 4 });
  assert.strictEqual(ok.status, 200);
  assert.strictEqual((await ok.json()).status, 'Assigned');
});

test('technician moves Assigned -> In Progress -> Done, cannot skip', async () => {
  assert.strictEqual((await call('PATCH', `/api/requests/${id}/status`, 'tech', { status: 'Done' })).status, 400);
  assert.strictEqual((await call('PATCH', `/api/requests/${id}/status`, 'tech', { status: 'In Progress' })).status, 200);
  assert.strictEqual((await call('PATCH', `/api/requests/${id}/review`, 'user', { decision: 'confirm', completionId: 0 })).status, 409);
  const done = await call('PATCH', `/api/requests/${id}/status`, 'tech', { status: 'Done' });
  assert.strictEqual((await done.json()).status, 'Done');
});

test('history is recorded and manager stats work', async () => {
  const d = await (await call('GET', `/api/requests/${id}`, 'user')).json();
  assert.strictEqual(d.history.length, 4);
  const s = await (await call('GET', '/api/requests/stats', 'manager')).json();
  assert.ok(s.total >= 5);
});

test('only the requester can reopen and confirm the latest completion of the same request', async () => {
  const path = `/api/requests/${id}`;
  const beforeReview = await (await call('GET', path, 'user')).json();
  assert.strictEqual(beforeReview.confirmed_at, null);
  const completionId = beforeReview.history.at(-1).id;
  const review = (who, decision, note, cycle = completionId) =>
    call('PATCH', `${path}/review`, who, { decision, note, completionId: cycle });
  assert.strictEqual((await review('other', 'confirm')).status, 403);
  assert.strictEqual((await review('manager', 'confirm')).status, 403);
  assert.strictEqual((await review('tech', 'confirm')).status, 403);
  assert.strictEqual((await review('user', 'reopen', '  ')).status, 400);
  assert.strictEqual((await review('user', 'reopen', 'x'.repeat(501))).status, 400);

  const reopen = await review('user', 'reopen', 'Quạt vẫn kêu to.');
  assert.strictEqual(reopen.status, 200);
  const reopened = await reopen.json();
  assert.strictEqual(reopened.id, id);
  assert.strictEqual(reopened.assigned_to, beforeReview.assigned_to);
  assert.strictEqual(reopened.status, 'In Progress');
  assert.strictEqual(reopened.history.at(-1).note, 'Quạt vẫn kêu to.');
  for (const role of ['tech', 'manager']) {
    const notices = await (await call('GET', '/api/notifications', role)).json();
    assert.ok(notices.some(notice => notice.request_id === id && notice.message.includes('kiểm tra lại')));
  }

  const fixed = await (await call('PATCH', `${path}/status`, 'tech', { status: 'Done' })).json();
  assert.strictEqual((await review('user', 'confirm')).status, 409);
  const newCycle = fixed.history.at(-1).id;
  const outcomes = await Promise.all([review('user', 'confirm', undefined, newCycle), review('user', 'confirm', undefined, newCycle)]);
  assert.deepStrictEqual(outcomes.map(outcome => outcome.status).sort(), [200, 409]);
  const confirmed = await outcomes.find(outcome => outcome.ok).json();
  assert.strictEqual(confirmed.status, 'Done');
  assert.ok(confirmed.confirmed_at);
  assert.strictEqual(confirmed.history.filter(entry => entry.old_status === 'Done' && entry.new_status === 'Done').length, 1);
  assert.strictEqual((await review('user', 'reopen', 'Cần kiểm tra.', confirmed.history.at(-1).id)).status, 409);
  const list = await (await call('GET', '/api/requests', 'manager')).json();
  assert.strictEqual(list.find(request => request.id === id).confirmed_at, confirmed.confirmed_at);
});
