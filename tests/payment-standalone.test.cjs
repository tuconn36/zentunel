const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { webcrypto } = require('node:crypto');
const { TextEncoder } = require('node:util');
const root = path.join(__dirname, '..');
const read = p => fs.readFileSync(path.join(root,p),'utf8');
const core = require('../src/utils/paymentCore');

function storage() {
  const m = new Map();
  return { getItem:k=>m.has(k)?m.get(k):null, setItem:(k,v)=>m.set(k,String(v)), removeItem:k=>m.delete(k), entries:()=>[...m.entries()] };
}
async function transportTests() {
  const localStorage=storage(), sessionStorage=storage();
  const context={module:{exports:{}},localStorage,sessionStorage,crypto:webcrypto,TextEncoder,Uint8Array,Date};
  vm.runInNewContext(read('src/utils/paymentTransport.js'),context);
  const {store,take}=context.module.exports;
  const instruction={type:1,local:true,session:'a'.repeat(64)};
  localStorage.setItem('token','secret-login');
  await store('a&b',instruction);
  assert.equal(sessionStorage.entries().length,1);
  assert.ok(!sessionStorage.entries()[0][1].includes('secret-login'));
  assert.deepEqual(JSON.parse(JSON.stringify(await take('a&b'))),instruction);
  assert.equal(await take('a&b'),null);
  await store('x',instruction); assert.equal(await take('wrong'),null);
  await store('x',instruction); localStorage.setItem('token','other'); assert.equal(await take('x'),null);
  localStorage.setItem('token','secret-login'); await store('x',instruction);
  let [key,value]=sessionStorage.entries()[0]; const old=JSON.parse(value);old.created=Date.now()-60001;sessionStorage.setItem(key,JSON.stringify(old));
  assert.equal(await take('x'),null);assert.equal(sessionStorage.entries().length,0);
  localStorage.removeItem('token');await assert.rejects(store('x',instruction));
}
async function initTests() {
  const source=read('src/paymentStandalone.js').replace(/^import .*;\s*/gm,'').replace('start().catch(', 'globalThis.run = start; void 0 && start().catch(');
  for(const [search,expected,code] of [
    ['?type=order&code=a%26b',{type:'order',code:'a&b'},'a&b'],
    ['?type=deposit&code=d',{type:'deposit',code:'d'},''],
    ['?type=order&type=deposit&code=x',{type:['order','deposit'],code:'x'},''],
    ['?type=order&code=x&code=y',{type:'order',code:['x','y']},''],
    ['?type=order',{type:'order'},'']
  ]) {
    let restored, target, mounted=false;
    const context={URLSearchParams, location:{search},parseQuery:core.parseQuery,SharedPayment:{},
      restoreCheckout:async c=>{restored=c},createMemoryHistory:()=>({}),
      createRouter:()=>({replace:async t=>{target=t}}),
      createApp:()=>({use(){return this},mount(){mounted=true}})};
    vm.runInNewContext(source,context);await context.run();
    assert.equal(restored,code);assert.deepEqual(JSON.parse(JSON.stringify(target.query)),expected);assert.equal(mounted,true);
  }
  const build=read('vue.config.js'), entry=read('src/paymentEntry.js'), html=read('src/paymentTemplate.html');
  assert.match(build,/filename: "payment\.html"/);assert.match(build,/to: "payment-legacy\.html"/);
  assert.match(entry,/payment-legacy\.html/);assert.match(html,/noindex, nofollow/);
  assert.doesNotMatch(read('src/views/wallet/NapTien.vue'),/router\.push\(\{ path: '\/payment\.html'/);
  assert.doesNotMatch(read('src/views/shop/Payment.vue'),/router\.push\(\{ path: '\/payment\.html'/);
}
Promise.all([transportTests(),initTests()]).then(()=>console.log('standalone payment tests passed')).catch(e=>{console.error(e);process.exitCode=1});
