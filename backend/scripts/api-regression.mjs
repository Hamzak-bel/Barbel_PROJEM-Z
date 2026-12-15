import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

// Read-only API contract/regression check. It deliberately does not create or edit records.
const base = process.env.SERVIS_API_BASE || 'http://127.0.0.1:8080/servis/api';
const userEmail = process.env.DEMO_USER_EMAIL || 'kullanici@servis.local';
const technicianEmail = process.env.DEMO_TECH_EMAIL || 'teknisyen@servis.local';
const userPassword = process.env.DEMO_USER_PASSWORD;
const technicianPassword = process.env.DEMO_TECH_PASSWORD;

if (!userPassword || !technicianPassword) {
  throw new Error('Set DEMO_USER_PASSWORD and DEMO_TECH_PASSWORD in the environment; passwords are not stored in this script.');
}

const userFields = ['id', 'name', 'username', 'email', 'role'];
const sessionFields = ['id', 'role', 'name', 'username'];
const deviceFields = ['id', 'deviceType', 'brand', 'model', 'serialNumber', 'createdAt'];
const requestFields = [
  'id', 'deviceId', 'technicianId', 'issueDescription', 'status', 'createdAt', 'updatedAt',
  'deviceType', 'brand', 'model', 'serialNumber', 'customerName', 'customerId', 'technicianName',
];
const optionalRequestFields = ['diagnosis', 'repairNotes', 'estimatedCost', 'finalCost'];

function checkKeys(value, expected, label) {
  assert.deepEqual(Object.keys(value).sort(), [...expected].sort(), `${label} JSON fields changed`);
}

function checkRequest(value, label) {
  const expected = [...requestFields, ...optionalRequestFields.filter((field) => value[field] !== undefined)];
  checkKeys(value, expected, label);
  optionalRequestFields.forEach((field) => {
    if (value[field] === null) assert.fail(`${label} serializes null ${field}; baseline omits null Map values`);
  });
}

async function call(path, { method = 'GET', cookie, body, csrf = true } = {}) {
  return fetch(`${base}${path}`, {
    method,
    headers: {
      ...(cookie ? { Cookie: cookie } : {}),
      // Every request that changes data carries the CSRF header the BARBEL frontend sends.
      ...(csrf && method !== 'GET' ? { 'X-BARBEL-Request': '1' } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}

async function login(email, password, role) {
  const response = await call('/auth/login', { method: 'POST', body: { email, password } });
  assert.equal(response.status, 200, `${role} login failed`);
  const cookie = response.headers.get('set-cookie')?.split(';', 1)[0];
  assert.ok(cookie, `${role} login did not set a session cookie`);
  const user = await response.json();
  checkKeys(user, userFields, `${role} login`);
  assert.equal(user.role, role);
  return { cookie, user };
}

async function main() {
  const health = await call('/health');
  assert.equal(health.status, 200, 'health endpoint failed');
  const noCsrf = await call('/auth/login', { method: 'POST', body: { email: userEmail, password: userPassword }, csrf: false });
  assert.equal(noCsrf.status, 403, 'a POST without the CSRF header must be refused');

  const customer = await login(userEmail, userPassword, 'USER');
  const meResponse = await call('/auth/me', { cookie: customer.cookie });
  assert.equal(meResponse.status, 200);
  const me = await meResponse.json();
  checkKeys(me, sessionFields, 'session');
  assert.equal(me.id, customer.user.id);

  const devicesResponse = await call('/devices', { cookie: customer.cookie });
  assert.equal(devicesResponse.status, 200);
  const devices = await devicesResponse.json();
  assert.ok(Array.isArray(devices));
  devices.forEach((device) => checkKeys(device, deviceFields, 'device'));
  assert.equal(devices.filter((device) => device.serialNumber.startsWith('DEMO-SM-2026-')).length, 10);

  const customerRequestsResponse = await call('/requests', { cookie: customer.cookie });
  assert.equal(customerRequestsResponse.status, 200);
  const customerRequests = await customerRequestsResponse.json();
  assert.ok(Array.isArray(customerRequests));
  customerRequests.forEach((request) => checkRequest(request, 'service request'));
  const demoRequests = customerRequests.filter((request) => request.serialNumber.startsWith('DEMO-SM-2026-'));
  assert.equal(demoRequests.length, 12, 'customer demo request count changed');

  const ordered = rows => rows.slice().sort((a,b) => a.id - b.id)
    .map(row => Object.fromEntries(Object.entries(row).sort(([a],[b]) => a.localeCompare(b))));
  const snapshot = [ordered(devices), ordered(customerRequests)];
  console.log('Customer data SHA256', createHash('sha256').update(JSON.stringify(snapshot)).digest('hex'));

  const counts = {
    ATANDI: demoRequests.filter((request) => request.status === 'ATANDI').length,
    'İNCELEMEDE': demoRequests.filter((request) => request.status === 'İNCELEMEDE').length,
    ONARIMDA: demoRequests.filter((request) => request.status === 'ONARIMDA').length,
    TAMAMLANDI: demoRequests.filter((request) => request.status === 'TAMAMLANDI').length,
    ONARILAMADI: demoRequests.filter((request) => request.status === 'ONARILAMADI').length,
  };
  assert.deepEqual(counts, { ATANDI: 3, 'İNCELEMEDE': 3, ONARIMDA: 2, TAMAMLANDI: 3, ONARILAMADI: 1 });

  const detailResponse = await call(`/requests/${demoRequests[0].id}`, { cookie: customer.cookie });
  assert.equal(detailResponse.status, 200);
  checkRequest(await detailResponse.json(), 'request detail');

  const deniedCustomerWork = await call(`/requests/0/work`, {
    method: 'POST', cookie: customer.cookie, body: { status: demoRequests[0].status },
  });
  assert.equal(deniedCustomerWork.status, 403, 'customer must not update technician work');

  const technician = await login(technicianEmail, technicianPassword, 'TECHNICIAN');
  const queueResponse = await call('/requests', { cookie: technician.cookie });
  assert.equal(queueResponse.status, 200);
  const queue = await queueResponse.json();
  queue.forEach((request) => checkRequest(request, 'technician queue request'));
  assert.equal(queue.filter((request) => request.serialNumber.startsWith('DEMO-SM-2026-')).length, 12);

  assert.deepEqual(ordered(queue.filter(r => r.serialNumber.startsWith('DEMO-SM-2026-'))), ordered(demoRequests));
  assert.equal(demoRequests.reduce((sum,r) => sum + (r.finalCost ?? 0), 0), 10600);

  const deniedTechnicianDevices = await call('/devices', { cookie: technician.cookie });
  assert.equal(deniedTechnicianDevices.status, 403, 'technician must not use customer device endpoint');
  const deniedTechnicianCreate = await call('/requests', {
    method: 'POST', cookie: technician.cookie, body: { deviceId: 0, issueDescription: 'invalid test request' },
  });
  assert.equal(deniedTechnicianCreate.status, 403, 'technician must not create customer requests');

  const logoutResponse = await call('/auth/logout', { method: 'POST', cookie: technician.cookie });
  assert.equal(logoutResponse.status, 200);
  checkKeys(await logoutResponse.json(), ['message'], 'logout');
  const afterLogout = await call('/requests', { cookie: technician.cookie });
  assert.equal(afterLogout.status, 401, 'session must be invalid after logout');

  const reads = ['/account', '/requests', '/devices', '/auth/me'].map(path => call(path, { cookie: customer.cookie }));
  const customerLogout = await call('/auth/logout', { method: 'POST', cookie: customer.cookie });
  assert.equal(customerLogout.status, 200);
  for (const response of await Promise.all(reads)) {
    assert.ok([200, 401].includes(response.status), 'parallel logout read: ' + response.status);
  }
  assert.equal((await call('/account', { cookie: customer.cookie })).status, 401);
  console.log(JSON.stringify({
    result: 'passed',
    checks: ['health', 'csrf header', 'login/session', 'device JSON', 'request JSON/detail', 'demo counts/statuses', 'role authorization', 'logout'],
    demoDevices: 10,
    demoRequests: 12,
    statuses: counts,
  }, null, 2));
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
