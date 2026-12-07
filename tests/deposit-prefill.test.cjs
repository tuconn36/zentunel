const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const wallet = read('src/views/wallet/NapTien.vue').match(/<script setup[^>]*>([\s\S]*?)<\/script>/)[1].replace(/^import[\s\S]*?from\s+['"][^'"]+['"];?\s*/gm, '');

function setup(amount, response = {data:{payment_code:'actual-code'}}) {
  const route = {query:{amount}}, events = [];
  let watcher, mounted;
  const env = {
    ref:value=>({value}), reactive:value=>value, computed:fn=>({get value(){return fn()}}),
    URLSearchParams, window:{location:{set href(value){events.push(['navigate',value])}}},
    watch:(get,cb,opts)=>{watcher=()=>cb(get());if(opts.immediate)watcher()}, onMounted:fn=>mounted=fn,
    useRoute:()=>route, useRouter:()=>({push:target=>events.push(['route',JSON.parse(JSON.stringify(target))])}),
    useI18n:()=>({t:key=>key}), useToast:()=>({showToast:()=>{}}),
    WALLET_CONFIG:{minimumDepositAmount:10000,defaultSelectedAmount:16000,presetAmounts:[16000,20000]},
    formatMoney:x=>x, formatMoneyUnit:x=>x,
    getUserInfo:async()=>({data:{balance:0}}), getDeposits:async()=>({data:[]}),
    getDepositMethods:async()=>({data:[{id:2}]}),
    createSepayDeposit:async(...args)=>{events.push(['create',...args]);if(response instanceof Error)throw response;return response}
  };
  vm.runInNewContext(wallet+';globalThis.api={customAmount,selectedAmount,selectedMethod,amountErrorKey,isValidAmount,onCustomAmountInput,selectAmount,handleDeposit,openDepositOrder};',env);
  return {...env.api,events,mount:()=>mounted(),change:value=>{route.query.amount=value;watcher()}};
}

async function main() {
  const source = read('src/views/shop/OrderConfirm.vue');
  const fragment = source.slice(source.indexOf('    const userBalanceCents = computed('),source.indexOf('    const showExistingPlanWarning = computed('));
  const order = {computed:fn=>({get value(){return fn()}}),userInfo:{value:{balance:400000}},finalPrice:{value:2000000},plan:{value:{}},loading:{userInfo:false,plan:false},router:{push:target=>order.target=target}};
  vm.runInNewContext(fragment+';goDeposit();',order);
  assert.equal(order.target.path,'/nap-tien'); assert.equal(order.target.query.amount,16000);
  const c=setup(String(order.target.query.amount));
  assert.equal(c.customAmount.value,'16000'); assert.equal(c.selectedAmount.value,null); assert.deepEqual(c.events,[]);
  await c.mount(); assert.equal(c.selectedMethod.value,2); assert.deepEqual(c.events,[]);
  await c.handleDeposit(); assert.deepEqual(c.events,[['create',16000,2],['navigate','/payment.html?type=deposit&code=actual-code']]);
  c.events.length=0; c.customAmount.value='22000';c.onCustomAmountInput();await c.handleDeposit();assert.deepEqual(c.events[0],['create',22000,2]);
  c.change('20000');assert.equal(c.customAmount.value,'20000');assert.equal(c.selectedAmount.value,null);
  c.change('9999');assert.equal(c.amountErrorKey.value,'targetedUi.deposit.amountMinimum');assert.equal(c.isValidAmount.value,false);
  for(const value of ['10000','21474836']) {c.change(value);assert.equal(c.customAmount.value,value);assert.equal(c.isValidAmount.value,true)}
  for(const value of [undefined,null,['16000','20000'],true,'',' ',' 16000','-1','1.5','NaN','Infinity','0','21474837','9007199254740992']) {
    const x=setup(value);assert.equal(x.customAmount.value,'');assert.equal(x.selectedAmount.value,16000);assert.deepEqual(x.events,[]);
    x.change(value);assert.equal(x.selectedAmount.value,16000);
  }
  const manual=setup(); manual.selectAmount(20000);assert.equal(manual.isValidAmount.value,true);manual.customAmount.value='12000';manual.onCustomAmountInput();assert.equal(manual.selectedAmount.value,null);assert.equal(manual.isValidAmount.value,true);
  for(const response of [new Error('failed'),{data:{}}]) {const x=setup('16000',response);await x.mount();await x.handleDeposit();assert.deepEqual(x.events,[['create',16000,2]])}
  const history=setup();history.openDepositOrder({payment_code:'history'});assert.deepEqual(history.events,[['navigate','/payment.html?type=deposit&code=history']]);
  console.log('deposit prefill tests passed');
}
main().catch(error=>{console.error(error);process.exitCode=1});
