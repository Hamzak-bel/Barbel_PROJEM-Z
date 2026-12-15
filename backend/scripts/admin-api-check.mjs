import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';

/*
 * Administrator API check over HTTP: role isolation, CSRF, field allow-lists and the negative
 * scenarios of the administrator functions.
 *
 *   Read-only part (safe on any database):
 *     DEMO_ADMIN_PASSWORD=... DEMO_USER_PASSWORD=... DEMO_TECH_PASSWORD=... node admin-api-check.mjs
 *   Write part (creates qa_ accounts, devices and requests, deactivates and reassigns them). Run it only
 *   against Tomcat started with SERVIS_DB_CONFIG pointing at a TEST database, never the live one:
 *     ADMIN_CHECK_WRITES=test-database ... node admin-api-check.mjs
 * Passwords come only from the environment; temporary qa_ passwords are random and never printed.
 */
const base = process.env.SERVIS_API_BASE || 'http://127.0.0.1:8080/servis/api';
const env = name => { const value = process.env[name]; if (!value) throw new Error(`Set ${name} in the environment.`); return value; };
const adminLogin = process.env.DEMO_ADMIN_LOGIN || 'barbel_yonetici';
const userLogin = process.env.DEMO_USER_LOGIN || 'barbel_musteri';
const techLogin = process.env.DEMO_TECH_LOGIN || 'barbel_teknisyen';
const writes = process.env.ADMIN_CHECK_WRITES === 'test-database';
const passed = [];

async function call(path, { method = 'GET', cookie, body, csrf = true } = {}) {
  const response = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(cookie ? { Cookie: cookie } : {}),
      ...(csrf && method !== 'GET' ? { 'X-BARBEL-Request': '1' } : {}),
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(body !== undefined ? { body: typeof body === 'string' ? body : JSON.stringify(body) } : {}),
  });
  const text = await response.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { /* not JSON */ }
  return { status: response.status, json, text, cookie: response.headers.get('set-cookie')?.split(';', 1)[0] };
}

async function check(name, action) {
  await action();
  passed.push(name);
}

async function login(identifier, password, role) {
  const result = await call('/auth/login', { method: 'POST', body: { identifier, password } });
  assert.equal(result.status, 200, `${identifier} sign-in failed: ${result.text}`);
  assert.equal(result.json.role, role);
  return result.cookie;
}

function noSecrets(result, label) {
  assert.doesNotMatch(result.text, /password|passwordHash|password_hash|hash|sessionVersion|session_version|pbkdf2/i, `${label} leaks a secret field`);
}

async function main() {
  const admin = await login(adminLogin, env('DEMO_ADMIN_PASSWORD'), 'ADMIN');
  const user = await login(userLogin, env('DEMO_USER_PASSWORD'), 'USER');
  const tech = await login(techLogin, env('DEMO_TECH_PASSWORD'), 'TECHNICIAN');

  await check('anonymous admin call → 401', async () => {
    assert.equal((await call('/admin/stats')).status, 401);
  });
  for (const [label, cookie] of [['customer', user], ['technician', tech]]) {
    await check(`${label} cannot use any admin endpoint → 403`, async () => {
      for (const path of ['/admin/stats', '/admin/accounts', '/admin/requests', '/admin/devices', '/admin/payments', '/admin/audit', '/admin/accounts/1'])
        assert.equal((await call(path, { cookie })).status, 403, `${label} reached ${path}`);
      assert.equal((await call('/admin/accounts/1/status', { method: 'POST', cookie, body: { active: false } })).status, 403);
      assert.equal((await call('/admin/technicians', { method: 'POST', cookie, body: {} })).status, 403);
      assert.equal((await call('/admin/requests/1/assign', { method: 'POST', cookie, body: { technicianId: '2' } })).status, 403);
    });
  }
  await check('admin change without CSRF header → 403', async () => {
    assert.equal((await call('/admin/accounts/1/status', { method: 'POST', cookie: admin, body: { active: true }, csrf: false })).status, 403);
  });
  await check('admin cannot use customer-only and technician-only endpoints', async () => {
    assert.equal((await call('/devices', { cookie: admin })).status, 403);
    assert.equal((await call('/requests', { method: 'POST', cookie: admin, body: { deviceId: '1', issueDescription: 'x' } })).status, 403);
    assert.equal((await call('/requests/1/work', { method: 'POST', cookie: admin, body: { status: 'ONARIMDA' } })).status, 403);
  });

  let stats;
  await check('statistics are consistent and contain no secrets', async () => {
    const result = await call('/admin/stats', { cookie: admin });
    assert.equal(result.status, 200); noSecrets(result, 'stats');
    stats = result.json;
    const sum = Object.values(stats.byStatus).reduce((a, b) => a + b, 0);
    assert.equal(sum, stats.requests, 'status distribution must add up to the request count');
    assert.ok(stats.activeCustomers <= stats.customers && stats.activeTechnicians <= stats.technicians);
    assert.equal(stats.workload.length, stats.technicians);
  });
  let accounts;
  await check('account lists never contain passwords or hashes', async () => {
    const result = await call('/admin/accounts', { cookie: admin });
    assert.equal(result.status, 200); noSecrets(result, 'accounts');
    accounts = result.json;
    assert.equal(accounts.filter(a => a.role === 'USER').length, stats.customers);
    const detail = await call(`/admin/accounts/${accounts[0].id}`, { cookie: admin });
    assert.equal(detail.status, 200); noSecrets(detail, 'account detail');
  });
  await check('role filter and unknown role', async () => {
    const technicians = await call('/admin/accounts?role=TECHNICIAN', { cookie: admin });
    assert.ok(technicians.json.every(a => a.role === 'TECHNICIAN'));
    assert.equal((await call('/admin/accounts?role=GUEST', { cookie: admin })).status, 400);
    assert.equal((await call('/admin/accounts?active=maybe', { cookie: admin })).status, 400);
  });
  await check('search input is data, not SQL', async () => {
    // 'barbel_m_steri' would match barbel_musteri if _ were a LIKE wildcard; escaped it matches nothing.
    for (const q of ["' OR 1=1 --", '%', 'barbel%musteri', 'barbel_m_steri', '\\', 'x'.repeat(500)]) {
      const result = await call('/admin/accounts?q=' + encodeURIComponent(q), { cookie: admin });
      assert.equal(result.status, 200, `search ${q.slice(0, 12)} failed`);
      assert.equal(result.json.length, 0, `search ${q.slice(0, 12)} must not match everything`);
      assert.equal((await call('/admin/requests?q=' + encodeURIComponent(q), { cookie: admin })).status, 200);
      assert.equal((await call('/admin/devices?q=' + encodeURIComponent(q), { cookie: admin })).status, 200);
    }
  });
  await check('unknown ids and malformed input', async () => {
    assert.equal((await call('/admin/accounts/999999999', { cookie: admin })).status, 404);
    assert.equal((await call('/admin/requests?technician=abc', { cookie: admin })).status, 400);
    assert.equal((await call('/admin/requests?status=UNKNOWN', { cookie: admin })).status, 400);
    assert.equal((await call('/admin/requests/999999999/assign', { method: 'POST', cookie: admin, body: { technicianId: '2' } })).status, 404);
    assert.equal((await call('/admin/accounts/1/status', { method: 'POST', cookie: admin, body: '{"active":"yes"}' })).status, 400);
    assert.equal((await call('/admin/accounts/1/status', { method: 'POST', cookie: admin, body: 'not json' })).status, 400);
  });
  await check('mass assignment: role, password or active cannot be sent with a profile edit', async () => {
    const target = accounts.find(a => a.role === 'USER');
    for (const extra of [{ role: 'ADMIN' }, { password: 'x' }, { active: false }, { passwordHash: 'x' }]) {
      const result = await call(`/admin/accounts/${target.id}`, { method: 'PUT', cookie: admin,
        body: { fullName: target.fullName, username: target.username, email: target.email, phone: target.phone, ...extra } });
      assert.equal(result.status, 400, `field ${Object.keys(extra)[0]} must be refused`);
    }
    assert.equal((await call('/admin/accounts/1/status', { method: 'POST', cookie: admin, body: { active: true, role: 'ADMIN' } })).status, 400);
  });
  await check('public sign-up cannot choose a role', async () => {
    const result = await call('/auth/register', { method: 'POST', body: { fullName: 'Rol Deneme', username: 'qa_role_try', email: 'qa_role_try@example.test',
      password: 'Guclu-Sifre-123', passwordConfirm: 'Guclu-Sifre-123', role: 'ADMIN' } });
    assert.equal(result.status, 400);
  });
  const self = (await call('/admin/accounts?role=ADMIN', { cookie: admin })).json.find(a => a.username === adminLogin);
  await check('administrator accounts cannot be edited or deactivated here', async () => {
    const edit = await call(`/admin/accounts/${self.id}`, { method: 'PUT', cookie: admin,
      body: { fullName: self.fullName, username: self.username, email: self.email, phone: self.phone } });
    assert.equal(edit.status, 403);
    assert.equal((await call(`/admin/accounts/${self.id}/status`, { method: 'POST', cookie: admin, body: { active: false } })).status, 409);
  });

  if (!writes) {
    console.log(JSON.stringify({ result: 'ok', mode: 'read-only', passed }, null, 2));
    return;
  }

  // ---- write part: test database only ----
  const tag = randomBytes(3).toString('hex');
  const secret = () => 'Qa-' + randomBytes(9).toString('base64url') + '9!';
  const newTech = async name => {
    const password = secret();
    const result = await call('/admin/technicians', { method: 'POST', cookie: admin, body: { fullName: `QA ${name}`, username: `qa_${name}_${tag}`,
      email: `qa_${name}_${tag}@example.test`, password, passwordConfirm: password } });
    assert.equal(result.status, 201, result.text);
    return { id: result.json.id, login: `qa_${name}_${tag}`, password };
  };
  let first, second;
  await check('administrator creates technicians; weak or duplicate input is refused', async () => {
    first = await newTech('t1');
    second = await newTech('t2');
    const weak = await call('/admin/technicians', { method: 'POST', cookie: admin, body: { fullName: 'QA Zayıf', username: `qa_weak_${tag}`,
      email: `qa_weak_${tag}@example.test`, password: '123', passwordConfirm: '123' } });
    assert.equal(weak.status, 400);
    const duplicate = await call('/admin/technicians', { method: 'POST', cookie: admin, body: { fullName: 'QA Kopya', username: first.login,
      email: `qa_dup_${tag}@example.test`, password: first.password, passwordConfirm: first.password } });
    assert.equal(duplicate.status, 409);
    const created = await call(`/admin/accounts/${first.id}`, { cookie: admin });
    assert.equal(created.json.account.role, 'TECHNICIAN');
  });

  // A customer with one open request.
  const customerPassword = secret();
  const register = await call('/auth/register', { method: 'POST', body: { fullName: 'QA Müşteri', username: `qa_c_${tag}`,
    email: `qa_c_${tag}@example.test`, password: customerPassword, passwordConfirm: customerPassword } });
  assert.equal(register.status, 201, register.text);
  const customer = await login(`qa_c_${tag}`, customerPassword, 'USER');
  const device = await call('/devices', { method: 'POST', cookie: customer, body: { deviceType: 'Dizüstü bilgisayar', brand: 'QA', model: 'Admin', serialNumber: `QA-ADM-${tag}` } });
  assert.equal(device.status, 201, device.text);
  const opened = await call('/requests', { method: 'POST', cookie: customer, body: { deviceId: String(device.json.id), issueDescription: 'Yönetici testi' } });
  assert.equal(opened.status, 201, opened.text);
  const requestId = opened.json.id;
  const customerId = (await call('/admin/accounts?q=' + `qa_c_${tag}`, { cookie: admin })).json[0].id;

  await check('reassignment goes only to an active technician and is recorded in history and audit', async () => {
    assert.equal((await call(`/admin/requests/${requestId}/assign`, { method: 'POST', cookie: admin, body: { technicianId: String(customerId) } })).status, 400);
    const target = (await call(`/requests/${requestId}`, { cookie: admin })).json.technicianId === first.id ? second : first;
    const result = await call(`/admin/requests/${requestId}/assign`, { method: 'POST', cookie: admin, body: { technicianId: String(target.id) } });
    assert.equal(result.status, 200, result.text);
    assert.equal(result.json.technicianId, target.id);
    assert.equal((await call(`/admin/requests/${requestId}/assign`, { method: 'POST', cookie: admin, body: { technicianId: String(target.id) } })).status, 400);
    const history = await call(`/requests/${requestId}/history`, { cookie: admin });
    assert.ok(history.json.some(event => event.note?.startsWith('Yönetici ataması')));
    const audit = await call('/admin/audit', { cookie: admin });
    assert.ok(audit.json.some(row => row.action === 'REQUEST_ASSIGNED' && row.targetId === requestId));
    noSecrets(audit, 'audit');
  });
  const owner = (await call(`/requests/${requestId}`, { cookie: admin })).json.technicianId === first.id ? first : second;
  const other = owner === first ? second : first;
  await check('technician with open work: deactivation without transfer → 409, invalid transfer → 400', async () => {
    assert.equal((await call(`/admin/accounts/${owner.id}/status`, { method: 'POST', cookie: admin, body: { active: false } })).status, 409);
    assert.equal((await call(`/admin/accounts/${owner.id}/status`, { method: 'POST', cookie: admin, body: { active: false, transferTo: customerId } })).status, 400);
    assert.equal((await call(`/admin/accounts/${owner.id}/status`, { method: 'POST', cookie: admin, body: { active: false, transferTo: owner.id } })).status, 400);
  });
  await check('deactivation with transfer ends the old session and blocks sign-in until reactivated', async () => {
    const session = await login(owner.login, owner.password, 'TECHNICIAN');
    const result = await call(`/admin/accounts/${owner.id}/status`, { method: 'POST', cookie: admin, body: { active: false, transferTo: other.id } });
    assert.equal(result.status, 200, result.text);
    assert.equal(result.json.active, false);
    assert.equal((await call('/requests', { cookie: session })).status, 401, 'old session must end');
    assert.equal((await call('/auth/login', { method: 'POST', body: { identifier: owner.login, password: owner.password } })).status, 401);
    assert.equal((await call(`/requests/${requestId}`, { cookie: admin })).json.technicianId, other.id);
    assert.equal((await call(`/admin/requests/${requestId}/assign`, { method: 'POST', cookie: admin, body: { technicianId: String(owner.id) } })).status, 400,
      'an inactive technician must not receive work');
    const back = await call(`/admin/accounts/${owner.id}/status`, { method: 'POST', cookie: admin, body: { active: true } });
    assert.equal(back.status, 200);
    assert.equal((await call('/requests', { cookie: session })).status, 401, 'reactivation must not revive an old session');
    await login(owner.login, owner.password, 'TECHNICIAN');
  });
  await check('customer deactivation ends sessions; profile edit cannot change role', async () => {
    assert.equal((await call(`/admin/accounts/${customerId}/status`, { method: 'POST', cookie: admin, body: { active: false } })).status, 200);
    assert.equal((await call('/devices', { cookie: customer })).status, 401);
    assert.equal((await call(`/admin/accounts/${customerId}/status`, { method: 'POST', cookie: admin, body: { active: true } })).status, 200);
    const edit = await call(`/admin/accounts/${customerId}`, { method: 'PUT', cookie: admin,
      body: { fullName: 'QA Müşteri Düzenlendi', username: `qa_c_${tag}`, email: `qa_c_${tag}@example.test`, phone: null } });
    assert.equal(edit.status, 200, edit.text);
    assert.equal(edit.json.account.fullName, 'QA Müşteri Düzenlendi');
    assert.equal(edit.json.account.role, 'USER');
    const taken = await call(`/admin/accounts/${customerId}`, { method: 'PUT', cookie: admin,
      body: { fullName: 'QA', username: userLogin, email: `qa_c_${tag}@example.test`, phone: null } });
    assert.equal(taken.status, 409);
  });
  console.log(JSON.stringify({ result: 'ok', mode: 'read-only + writes (test database)', tag, passed }, null, 2));
}

main().catch(error => { console.error(error.message); console.error(`passed before failure: ${passed.length}`); process.exit(1); });
