const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const html = fs.readFileSync(require('node:path').join(__dirname, 'payment.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function element() {
  const classes = new Set();
  return {
    className: '', textContent: '', hidden: false, disabled: false, dataset: {},
    style: { setProperty() {} },
    classList: {
      add: value => classes.add(value), remove: value => classes.delete(value),
      contains: value => classes.has(value),
      toggle: (value, on) => on ? classes.add(value) : classes.delete(value),
    },
    querySelector() { return element(); },
    replaceChildren() {}, addEventListener() {},
  };
}

async function openPage(initialStatus = 0) {
  const nodes = new Map();
  const requests = [];
  const storage = new Map();
  let status = initialStatus;
  const data = {
    trade_no: 'order', total_amount: 105, status: initialStatus,
    created_at: Math.floor(Date.now() / 1000), expires_at: Math.floor(Date.now() / 1000) + 3600,
    plan: { name: 'Gói' }, bank: { bank: 'VCB', account: '123', name: 'TEST' },
    payment_code: 'ZEN007', session_id: 'session-secret',
  };
  const context = vm.createContext({
    URLSearchParams, Date, Number, String, Math, JSON,
    location: { hash: '#trade_no=order&session=session-secret', pathname: '/payment.html', search: '' },
    history: { replaceState() {} },
    sessionStorage: { getItem: key => storage.get(key) || null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) },
    document: {
      hidden: false,
      getElementById(id) { if (!nodes.has(id)) nodes.set(id, element()); return nodes.get(id); },
      createElement: () => element(), querySelectorAll: () => [], addEventListener() {},
    },
    window: { addEventListener() {} }, navigator: {},
    setTimeout: () => 1, clearTimeout() {}, setInterval: () => 1, clearInterval() {},
    fetch: async (url, options) => {
      requests.push({ url, options });
      if (options.method !== 'POST' && status === 401) {
        return { ok: false, status: 401, json: async () => ({ message: 'invalid session' }) };
      }
      return { ok: true, status: 200, json: async () => ({ data: options.method === 'POST' ? data : { status } }) };
    },
  });
  vm.runInContext(script, context);
  await new Promise(resolve => setImmediate(resolve));
  return { context, nodes, requests, storage, setStatus: value => { status = value; } };
}

test('session checkout displays server amount and polls using authorization header', async () => {
  const page = await openPage();
  assert.equal(page.nodes.get('amount').textContent, '105đ');
  assert.equal(page.nodes.get('memo').textContent, 'ZEN007');
  assert.deepEqual(JSON.parse(page.requests[0].options.body), { trade_no: 'order', session: 'session-secret' });
  page.setStatus(1);
  await vm.runInContext('checkStatus(true)', page.context);
  const request = page.requests[1];
  assert.equal(request.url.endsWith('/guest/payment/session/status'), true);
  assert.equal(request.url.includes('session-secret'), false);
  assert.equal(request.options.headers.Authorization, 'Bearer session-secret');
  assert.match(page.nodes.get('orderState').textContent, /đang kích hoạt/);
  page.setStatus(3);
  await vm.runInContext('checkStatus()', page.context);
  assert.equal(page.nodes.get('orderState').textContent, 'Thanh toán thành công');
  assert.equal(page.storage.size, 0);
});

test('invalidated session stops displaying a usable QR', async () => {
  const page = await openPage();
  page.setStatus(401);
  await vm.runInContext('checkStatus()', page.context);
  assert.equal(page.nodes.get('orderState').textContent, 'Phiên thanh toán hết hạn hoặc không còn hợp lệ');
  assert.equal(page.nodes.get('qrWrap').classList.contains('expired'), true);
  assert.equal(page.storage.size, 0);
});

test('discounted and cancelled orders are not reported as paid', async () => {
  for (const status of [2, 4]) {
    const page = await openPage(status);
    assert.notEqual(page.nodes.get('orderState').textContent, 'Thanh toán thành công');
    assert.equal(page.nodes.get('checkBtn').hidden, true);
  }
});
