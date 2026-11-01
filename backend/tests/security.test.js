// Integration tests for the security hardening: password policy, account lockout,
// token invalidation, input sanitising, product validation, response headers and
// the expiry of abandoned unpaid orders. Uses its own disposable database.
const test = require('node:test');
const assert = require('node:assert');

process.env.NODE_ENV = 'test';
process.env.MONGO_URI =
  process.env.TEST_MONGO_URI_SECURITY || 'mongodb://127.0.0.1:27017/order_system_security_test';
process.env.JWT_SECRET = 'test-secret';
process.env.PAYSTACK_SECRET_KEY = 'sk_test_secret';
process.env.CLIENT_URL = 'http://localhost:3000';
process.env.AUTH_RATE_LIMIT = '1000'; // many logins in one test run
process.env.RESEND_API_KEY = ''; // never reach the real email service

const mongoose = require('mongoose');
const app = require('../server');
const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');
const { expireStaleOrders } = require('../utils/expireOrders');

let server;
let baseUrl;
let admin;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const call = async (path, { method = 'GET', body, token, headers = {} } = {}) => {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, headers: res.headers, body: await res.json().catch(() => ({})) };
};
const register = (name, email, password = 'Str0ngPass') =>
  call('/api/auth/register', { method: 'POST', body: { name, email, password } });
const login = (email, password) => call('/api/auth/login', { method: 'POST', body: { email, password } });

test.before(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await mongoose.connection.dropDatabase();
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  const a = await register('Admin', 'admin@example.com');
  await User.updateOne({ _id: a.body.data._id }, { role: 'admin' });
  admin = (await login('admin@example.com', 'Str0ngPass')).body.data;
});

test.after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  await new Promise((resolve) => server.close(resolve));
});

test('passwords must be at least 8 characters with a letter and a number', async () => {
  for (const weak of ['short1', 'allletters', '12345678', 'a'.repeat(200) + '1']) {
    const res = await register('Weak', `weak${Math.random()}@example.com`, weak);
    assert.strictEqual(res.status, 400, weak.slice(0, 12));
  }
  assert.strictEqual((await register('Strong', 'strong@example.com', 'Str0ngPass')).status, 201);
});

test('five wrong passwords lock the account, and the lock expires', async () => {
  await register('Locky', 'locky@example.com');

  for (let i = 0; i < 5; i += 1) {
    assert.strictEqual((await login('locky@example.com', 'wrong-password1')).status, 401);
  }

  // Even the correct password is refused while the account is locked.
  const locked = await login('locky@example.com', 'Str0ngPass');
  assert.strictEqual(locked.status, 429);
  assert.match(locked.body.message, /Too many failed attempts/);

  // Simulate the lock running out: the correct password works and the counter resets.
  await User.updateOne({ email: 'locky@example.com' }, { lockUntil: new Date(Date.now() - 1000) });
  assert.strictEqual((await login('locky@example.com', 'Str0ngPass')).status, 200);
  const fresh = await User.findOne({ email: 'locky@example.com' }).select('+failedLoginAttempts +lockUntil');
  assert.strictEqual(fresh.failedLoginAttempts, 0);
  assert.strictEqual(fresh.lockUntil, undefined);
});

test('unknown emails and wrong passwords give the same answer', async () => {
  const unknown = await login('nobody@example.com', 'Str0ngPass');
  const wrong = await login('admin@example.com', 'not-the-password1');
  assert.strictEqual(unknown.status, 401);
  assert.strictEqual(wrong.status, 401);
  assert.strictEqual(unknown.body.message, wrong.body.message);
});

test('changing the password signs out older tokens', async () => {
  await register('Rotator', 'rotator@example.com');
  const first = (await login('rotator@example.com', 'Str0ngPass')).body.data;
  assert.strictEqual((await call('/api/auth/me', { token: first.token })).status, 200);

  await sleep(1100); // tokens are dated to the second
  const change = await call('/api/auth/me/password', {
    method: 'PUT',
    token: first.token,
    body: { currentPassword: 'Str0ngPass', newPassword: 'N3wStrongPass' },
  });
  assert.strictEqual(change.status, 200);

  const stale = await call('/api/auth/me', { token: first.token });
  assert.strictEqual(stale.status, 401);
  assert.match(stale.body.message, /password was changed/i);

  const second = (await login('rotator@example.com', 'N3wStrongPass')).body.data;
  assert.strictEqual((await call('/api/auth/me', { token: second.token })).status, 200);
});

test('database operators in query strings are stripped', async () => {
  await Product.create({ name: 'Plain Item', description: 'x', price: 100, category: 'Tools', stockQuantity: 5 });

  const normal = await call('/api/products?category=Tools');
  assert.strictEqual(normal.body.count, 1);

  // Without sanitising, {$ne: 'Tools'} would match every other product.
  const injected = await call('/api/products?category[$ne]=Nothing');
  assert.strictEqual(injected.body.count, 0);
});

test('product input is validated: image links, lengths and whole-number stock', async () => {
  const base = { name: 'Valid', description: 'ok', price: 10, category: 'Tools', stockQuantity: 1 };
  const post = (extra) => call('/api/products', { method: 'POST', token: admin.token, body: { ...base, ...extra } });

  assert.strictEqual((await post({ imageUrl: 'javascript:alert(1)' })).status, 400);
  assert.strictEqual((await post({ name: 'x'.repeat(121) })).status, 400);
  assert.strictEqual((await post({ stockQuantity: 1.5 })).status, 400);
  assert.strictEqual((await post({ imageUrl: 'https://example.com/a.jpg' })).status, 201);
});

test('responses carry security headers and are never cached', async () => {
  const res = await call('/api/products');
  assert.strictEqual(res.headers.get('x-content-type-options'), 'nosniff');
  assert.strictEqual(res.headers.get('cache-control'), 'no-store');
  assert.strictEqual(res.headers.get('x-powered-by'), null);
  assert.ok(res.headers.get('strict-transport-security'));
});

test('abandoned unpaid orders expire and return their stock; others are untouched', async () => {
  const user = await User.findOne({ email: 'strong@example.com' });
  const product = await Product.create({ name: 'Held Item', description: 'x', price: 500, category: 'Tools', stockQuantity: 10 });
  const items = [{ product: product._id, name: 'Held Item', quantity: 3, price: 500 }];
  const address = { street: '1 St', city: 'Lagos', state: 'Lagos', phone: '080' };
  const longAgo = new Date(Date.now() - 30 * 60 * 60 * 1000);

  const mk = (extra) => Order.collection.insertOne({
    user: user._id, orderItems: items, shippingAddress: address, totalAmount: 1500,
    status: 'pending', paymentStatus: 'pending', transaction: null, createdAt: longAgo, updatedAt: longAgo, ...extra,
  });
  const stale = (await mk({})).insertedId;
  const paid = (await mk({ paymentStatus: 'paid', status: 'processing' })).insertedId;
  const fresh = (await mk({ createdAt: new Date() })).insertedId;
  await Product.updateOne({ _id: product._id }, { stockQuantity: 1 }); // 3 + 3 + 3 reserved earlier

  const expired = await expireStaleOrders(24);
  assert.strictEqual(expired, 1);

  assert.strictEqual((await Order.findById(stale)).status, 'cancelled');
  assert.strictEqual((await Order.findById(paid)).status, 'processing');
  assert.strictEqual((await Order.findById(fresh)).status, 'pending');
  assert.strictEqual((await Product.findById(product._id)).stockQuantity, 4); // 1 + 3 returned

  // Running it again must not release the same stock twice.
  assert.strictEqual(await expireStaleOrders(24), 0);
  assert.strictEqual((await Product.findById(product._id)).stockQuantity, 4);
});
