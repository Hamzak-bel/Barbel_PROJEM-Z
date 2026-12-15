// Disposable database only. Requires demo-data.sql, one review from ui-reviews.mjs,
// and QA users other_USER / other_TECHNICIAN with their respective demo passwords.
import assert from 'node:assert/strict';

if (process.env.REVIEW_TEST_DB !== 'disposable') throw Error('Requires a disposable test database.');
const base = process.env.SERVIS_API_BASE || 'http://127.0.0.1:8080/servis/api';
async function client(identifier, password) {
  let cookie = '';
  async function request(path, method = 'GET', body, expected = 200) {
    const response = await fetch(base + path, {
      method, headers: { cookie, 'Content-Type': 'application/json', 'X-BARBEL-Request': '1' },
      body: JSON.stringify(body)
    });
    assert.equal(response.status, expected, identifier + ' ' + method + ' ' + path + ' HTTP ' + response.status);
    if (!cookie) cookie = response.headers.get('set-cookie').split(';')[0];
    return response.json();
  }
  await request('/auth/login', 'POST', { identifier, password });
  return request;
}

const env = process.env;
const user = await client('barbel_musteri', env.DEMO_USER_PASSWORD);
const other = await client('other_USER', env.DEMO_USER_PASSWORD);
const tech = await client('barbel_teknisyen', env.DEMO_TECH_PASSWORD);
const outsider = await client('other_TECHNICIAN', env.DEMO_TECH_PASSWORD);
const admin = await client('barbel_yonetici', env.DEMO_ADMIN_PASSWORD);
const requests = await user('/requests');
const report = await admin('/reviews');
assert.equal(report.reviews.length, 1);
assert.equal(report.completed, requests.filter(r => r.status === 'TAMAMLANDI').length);
assert.equal(report.reviews[0].rating, 4);
assert.deepEqual(await tech('/reviews'), report);
assert.deepEqual(await outsider('/reviews?technicianId=' + report.reviews[0].technicianId), {reviews: [], completed: 0});
await user('/reviews', 'GET', undefined, 403);
const url = id => '/requests/' + id + '/review';
const saved = url(report.reviews[0].requestId);
const open = url(requests.find(r => r.status !== 'TAMAMLANDI').id);
const fresh = url(requests.find(r => r.status === 'TAMAMLANDI' && url(r.id) !== saved).id);
const input = {rating: 3};
await user(open, 'POST', input, 409);
await user(saved, 'POST', input, 409);
await user(fresh, 'PUT', input, 409);
await other(saved, 'PUT', input, 404);
await other(fresh, 'POST', input, 404);
await other(saved, 'GET', undefined, 404);
await tech(saved, 'PUT', input, 403);
await admin(saved, 'PUT', input, 403);
for (const rating of [0, 6, -1, 1.2, '4', null, true]) await user(fresh, 'POST', {rating}, 400);
await user(fresh, 'POST', {rating: 2, comment: 'a'.repeat(1001)}, 400);
await user(fresh, 'POST', {rating: 2, userId: 1}, 400);
await user(fresh, 'POST', {rating: 1}, 201);
assert.equal((await user(fresh)).reviews[0].comment, '');
assert.equal((await admin('/reviews')).reviews.length, 2);
console.log('Review API validation, role isolation, persistence and totals passed');
