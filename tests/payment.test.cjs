const assert = require('node:assert/strict');
const fs = require('node:fs');
const { parseQuery, matches, deadline, checkout, statusText } = require('../src/utils/paymentCore.js');
assert.deepEqual(parseQuery({ type:'order', code:'a&b' }), { type:'order', code:'a&b' });
for (const query of [{},{type:['order','deposit'],code:'x'},{type:'order',code:['a','b']},{type:'other',code:'x'},{type:'deposit',code:''}]) assert.equal(parseQuery(query), null);
assert.equal(matches('order','x',{trade_no:'y'}), false);
assert.equal(matches('deposit','x',{payment_code:'x'}), true);
assert.equal(deadline({created_at:1000}), 2800000);
assert.equal(deadline({created_at:'1000',expires_at:'1100'}), 1100000);
assert.equal(deadline({created_at:'2025-01-01T00:00:00Z'}), Date.parse('2025-01-01T00:30:00Z'));
assert.equal(deadline({created_at:1000,expires_at:1100}), 1100000);
assert.equal(deadline({}), 0);
assert.match(statusText(1), /xử lý/); assert.match(statusText(3), /thành công/); assert.match(statusText(4), /quy đổi/);
assert.deepEqual(checkout({type:0,data:'raw'},'https://example.test','x'),{type:0,data:'raw'});
assert.deepEqual(checkout({type:-1,data:true},'https://example.test','x'),{type:-1});
const url='https://gateway.test/pay?sig=a%2Bb&x=1'; assert.equal(checkout({type:1,data:url},'https://example.test','x').data,url);
assert.equal(checkout({type:1,data:'https://example.test/payment.html?code=x'},'https://example.test','x').data,undefined);
assert.throws(()=>checkout({type:1,data:'javascript:alert(1)'},'https://example.test','x'));
const page=fs.readFileSync(require('node:path').join(__dirname,'../src/views/payment/SharedPayment.vue'),'utf8');
assert.match(page, /v-if="error" class="error show" role="alert"/);
assert.match(page,/selected\.type === 'order' \? getOrderDetail\(selected\.code\) : getDeposit\(selected\.code\)/);
console.log('payment tests passed');

const vm = require('node:vm');
const path = require('node:path');
const core = require('../src/utils/paymentCore.js');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
function script(file) {
  return read(file).match(/<script(?: setup[^>]*)?>([\s\S]*?)<\/script>/)[1].replace(/^import[\s\S]*?from\s+['"][^'"]+['"];?\s*/gm, '');
}
function setupShared(checkoutInstruction = {type:1,data:'https://gateway.test/pay?sig=a%2Bb'}, standalone = false) {
  const route = { fullPath:'', query:{} }, calls=[], pending=[];
  let watcher, unmount;
  const context = {
    ...core, URLSearchParams, Date, document:{hidden:false}, navigator:{}, window:{location:{pathname:standalone ? '/payment.html' : '/'}}, localStorage:{getItem:()=>null},
    ref:value=>({value}), computed:fn=>({get value(){return fn();}}),
    watch:(_fn,cb,opts)=>{watcher=cb;if(opts.immediate)cb();}, onBeforeUnmount:fn=>unmount=fn,
    useRoute:()=>route, setInterval:()=>1, clearInterval:()=>{},
    getCheckout:()=>checkoutInstruction, clearCheckout:code=>calls.push(['clear',code]),
    formatMoney:n=>`cents:${n}`, formatMoneyUnit:n=>`units:${n}`,
    getOrderDetail:code=>request('order',code), getDeposit:code=>request('deposit',code), getPaymentSession:(code,token)=>request('session',code,token)
  };
  function request(type,code,token){calls.push(token ? [type,code,token] : [type,code]);return new Promise((resolve,reject)=>pending.push({resolve,reject}));}
  const source=script('src/views/payment/SharedPayment.vue')+'\n;globalThis.exposed={selection,record,instruction,error,active,amount,transferAmount,bankReady,deadlineValue,paymentSession,currentStatus,qrUrl,load};';
  vm.runInNewContext(source,context);
  return { ...context.exposed, calls,pending, route, switchTo(query){route.query=query;route.fullPath=JSON.stringify(query);watcher();},unmount };
}
const flush = () => new Promise(resolve=>setImmediate(resolve));
async function componentTests(){
  const anonymous=setupShared(undefined,true);anonymous.switchTo({type:'deposit',code:'x'});assert.match(anonymous.error.value,/đăng nhập/);assert.equal(anonymous.calls.length,0);
  const c=setupShared();
  for(const query of [{},{type:'order',code:['a','b']},{type:['order','deposit'],code:'a'},{type:'deposit',code:'  ' }]) c.switchTo(query);
  assert.equal(c.calls.length,0);
  c.switchTo({type:'order',code:'a'}); assert.deepEqual(c.calls[0],['order','a']);
  c.pending[0].resolve({data:{trade_no:'a',status:0,created_at:Date.now()/1000,total_amount:12300,payment_code:'bad',bank:{bank:'b',account:'a'},amount:100}}); await flush();
  assert.equal(c.active.value,true); assert.equal(c.amount.value,'cents:12300'); assert.equal(c.bankReady.value,false); assert.equal(c.instruction.value.data,'https://gateway.test/pay?sig=a%2Bb');
  for(const status of [1,3,4,null,undefined,'',false,' ']) {c.record.value.status=status;assert.equal(c.active.value,false);}
  c.record.value.status=0; c.record.value.created_at=null; assert.equal(c.active.value,false);
  c.load(); c.pending[1].reject({response:{status:401}}); await flush(); assert.equal(c.record.value,null);assert.equal(c.instruction.value,null);
  c.switchTo({type:'deposit',code:'d'});assert.deepEqual(c.calls.at(-1),['deposit','d']);
  c.pending[2].resolve({data:{payment_code:'d',status:0,created_at:Date.now()/1000,amount:12000,bank:{bank:'B',account:'A'}}}); await flush();
  assert.equal(c.amount.value,'units:12000');assert.equal(c.transferAmount.value,12000);assert.ok(c.bankReady.value);
  c.record.value.amount='12000';assert.equal(c.transferAmount.value,12000);assert.ok(c.bankReady.value);
  c.record.value.amount='12d00';assert.equal(c.transferAmount.value,0);assert.ok(!c.bankReady.value);
  c.load();c.pending[3].resolve({data:{payment_code:'other'}});await flush();assert.equal(c.record.value,null);assert.match(c.error.value,/khớp/);
  c.switchTo({type:'order',code:'old'});c.switchTo({type:'deposit',code:'new'});c.pending[4].resolve({data:{trade_no:'old'}});await flush();assert.equal(c.record.value,null);
  c.unmount();c.pending[5].resolve({data:{payment_code:'new'}});await flush();assert.equal(c.record.value,null);
  const e=setupShared();e.switchTo({type:'order',code:'x'});e.pending[0].reject(new Error('network'));await flush();assert.deepEqual(e.calls,[['order','x']]);
}
for(const value of [null,undefined,'',' ',true,false,-1,'-1','nonsense',{},[]]) {assert.equal(core.deadline({created_at:value,expires_at:2000}),0);assert.match(core.statusText(value),/không xác định/);}
assert.equal(core.deadline({created_at:1000,expires_at:999999}),2800000);
assert.equal(core.deadline({created_at:1000,expires_at:1100}),1100000);
componentTests().then(()=>console.log('component payment tests passed')).catch(e=>{console.error(e);process.exitCode=1;});

function contextTests(){
  let token='a'; const env={checkout:core.checkout,window:{location:{origin:'https://example.test'}},localStorage:{getItem:()=>token}};
  const code=read('src/utils/paymentContext.js').replace(/^import .*;\s*/gm,'').replace(/export /g,'');
  vm.runInNewContext(code+';globalThis.api={saveCheckout,getCheckout,clearCheckout}',env);
  env.api.saveCheckout('x',{type:0,data:'qr'});assert.equal(env.api.getCheckout('x').data,'qr'); token='b';assert.equal(env.api.getCheckout('x'),null);token='a';env.api.clearCheckout('x');assert.equal(env.api.getCheckout('x'),null);
}
async function actionTests(){
  const events=[];let response={type:0,data:'raw'};
  const env={ref:value=>({value}),reactive:value=>value,computed:fn=>({get value(){return fn()}}),onMounted:()=>{},onBeforeUnmount:()=>{},watch:()=>{},nextTick:()=>{},useI18n:()=>({t:x=>x}),useToast:()=>({showToast:()=>{}}),useRoute:()=>({query:{}}),useRouter:()=>({push:x=>events.push(['route',x])}),window:{location:{origin:'https://example.test',set href(value){events.push(['navigate',value])}}},URLSearchParams,document:{},PAYMENT_CONFIG:{},formatMoney:x=>x,checkoutOrder:async(...a)=>{events.push(['checkout',...a]);return response},saveCheckout:(code,r)=>{events.push(['save',core.checkout(r,'https://example.test',code)])},transferCheckout:async()=>{},console:{error:()=>{}}};
  let shop=script('src/views/shop/Payment.vue');shop=shop.slice(shop.indexOf('  setup() {')+'  setup() {'.length);shop=shop.slice(0,shop.indexOf('    return {'))+';globalThis.api={processPayment,orderDetail,selectedMethod};';
  vm.runInNewContext(shop,env);env.api.orderDetail.value={trade_no:'x'};env.api.selectedMethod.value=7;
  for(response of [{type:0,data:'raw'},{type:1,data:'https://gateway.test/?sig=a%2Bb'},{type:-1,data:true}]) {events.length=0;await env.api.processPayment();assert.deepEqual(events.map(x=>x[0]),['checkout','save','navigate']);assert.equal(events[1][1].type,response.type);if(response.type===1)assert.equal(events[1][1].data,response.data);}
  response={type:1,data:'javascript:bad'};events.length=0;await env.api.processPayment();assert.deepEqual(events.map(x=>x[0]),['checkout']);
  const walletEnv={...env, WALLET_CONFIG:{minimumDepositAmount:10000},formatMoneyUnit:x=>x,createSepayDeposit:async(...args)=>{events.push(['create',...args]);return {data:{payment_code:'dep'}}},getDeposits:async()=>({data:[]})};
  let wallet=script('src/views/wallet/NapTien.vue');wallet+=';globalThis.api={handleDeposit,openDepositOrder,customAmount,onCustomAmountInput,selectedAmount,selectedMethod};';vm.runInNewContext(wallet,walletEnv);
  events.length=0;walletEnv.api.customAmount.value='9999';walletEnv.api.onCustomAmountInput();await walletEnv.api.handleDeposit();assert.equal(events.length,0);
  walletEnv.api.customAmount.value='12000';walletEnv.api.onCustomAmountInput();walletEnv.api.selectedMethod.value=2;await walletEnv.api.handleDeposit();assert.deepEqual(events[0],['create',12000,2]);assert.equal(new URLSearchParams(events[1][1].split('?')[1]).get('code'),'dep');
  events.length=0;walletEnv.api.openDepositOrder({payment_code:'history'});assert.equal(new URLSearchParams(events[0][1].split('?')[1]).get('code'),'history');
  assert.doesNotMatch(read('src/views/wallet/NapTien.vue').split('<script')[0],/qr-stage|qr-code|payment-card/i);
}
contextTests();actionTests().then(()=>console.log('checkout and wallet action tests passed')).catch(e=>{console.error(e);process.exitCode=1;});
async function sessionTests() {
  const token='a'.repeat(64), local=checkout({type:1,data:`https://zentunel.id.vn/payment.html#trade_no=x&session=${token}`},'https://example.test','x');
  assert.equal(local.session,token); assert.equal(local.data,undefined);
  for(const fragment of [`trade_no=x&session=${token}&session=${token}`,`trade_no=x&trade_no=x&session=${token}`,`trade_no=x&session=${'A'.repeat(64)}`]) assert.equal(checkout({type:1,data:`https://zentunel.id.vn/payment.html#${fragment}`},'https://example.test','x').session,undefined);
  const created=Math.floor(Date.now()/1000), order={trade_no:'x',status:0,created_at:created,total_amount:100000,handling_amount:5000};
  const session={trade_no:'x',status:0,created_at:created,expires_at:created+7200,total_amount:'1050',bank:{bank:'B',account:'123',name:'N'},payment_code:'ZEN001',session_id:token,plan:{name:'P'}};
  const c=setupShared(local); c.switchTo({type:'order',code:'x'});assert.equal(c.calls.length,1);c.pending[0].resolve({data:order});await flush();assert.deepEqual(c.calls[1],['session','x',token]); c.pending[1].resolve({data:session});await flush();assert.equal(c.amount.value,'units:1050');assert.equal(c.transferAmount.value,1050);assert.ok(c.bankReady.value);assert.match(c.qrUrl.value,/amount=1050/);assert.ok(c.deadlineValue.value <= (created+1800)*1000);assert.ok(!JSON.stringify(c.route.query).includes(token));
  for(const status of [1,3,4]) {c.paymentSession.value={...session,status};assert.equal(c.active.value,false);assert.equal(c.currentStatus.value,status);}
  for(const bad of [{...session,trade_no:'bad'},{...session,session_id:'b'.repeat(64)},{...session,total_amount:'1.5'},{...session,bank:{bank:'B',account:'a'}},{...session,expires_at:null}]) {const d=setupShared(local);d.switchTo({type:'order',code:'x'});d.pending[0].resolve({data:order});await flush();d.pending[1].resolve({data:bad});await flush();assert.equal(d.paymentSession.value,null);assert.equal(d.instruction.value,null);assert.match(d.error.value,/không khả dụng/);}
  const u=setupShared(local);u.switchTo({type:'order',code:'x'});u.pending[0].resolve({data:order});await flush();u.pending[1].reject({response:{status:401}});await flush();assert.equal(u.instruction.value,null);assert.equal(u.bankReady.value,false);
  const m=setupShared(local);m.switchTo({type:'order',code:'x'});m.pending[0].resolve({data:{...order,trade_no:'other'}});await flush();assert.equal(m.calls.filter(x=>x[0]==='session').length,0);
  const r=setupShared(local);r.switchTo({type:'order',code:'x'});r.pending[0].resolve({data:order});await flush();r.switchTo({type:'deposit',code:'d'});assert.ok(r.calls.some(call=>call[0]==='clear' && call[1]==='x'));r.pending[1].resolve({data:session});await flush();assert.equal(r.paymentSession.value,null);
  const v=setupShared(local);v.switchTo({type:'order',code:'x'});v.pending[0].resolve({data:order});await flush();v.pending[1].resolve({data:session});await flush();v.unmount();assert.equal(v.instruction.value,null);assert.equal(v.paymentSession.value,null);assert.ok(v.calls.some(call=>call[0]==='clear' && call[1]==='x'));
}
sessionTests().then(()=>console.log('session payment tests passed')).catch(e=>{console.error(e);process.exitCode=1;});
