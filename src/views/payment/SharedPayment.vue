<template>
  <div class="payment-page"><div class="wrap">
    <header class="brand"><b>ZEN<span>TUNNEL</span></b><span>Thanh toán an toàn</span></header>
    <h1>{{ selection?.type === 'deposit' ? 'Nạp tiền vào ví' : selection?.type === 'order' ? 'Thanh toán đơn hàng' : 'Thanh toán' }}</h1>
    <p class="intro">Hệ thống tự xác nhận sau khi nhận được thanh toán.</p>
    <p v-if="error" class="error show" role="alert">{{ error }}</p>
    <a v-if="!record && standalone" class="btn ghost" href="/#/login">Đăng nhập hoặc quay lại</a>
    <router-link v-else-if="!record" class="btn ghost" :to="selection?.type === 'deposit' ? '/nap-tien' : '/'">Quay lại</router-link>
    <main v-if="record" class="layout">
      <section class="card order"><div class="card-head"><h2>Thông tin giao dịch</h2></div><div class="content">
        <div class="amount-label">Tổng thanh toán</div><div class="amount">{{ amount }} đ</div>
        <div class="info-row"><span>Mã giao dịch</span><strong>{{ selection.code }}</strong></div>
        <div v-if="record.plan?.name" class="info-row"><span>Gói dịch vụ</span><strong>{{ record.plan.name }}</strong></div>
        <div class="info-row"><span>Trạng thái</span><strong>{{ statusText(currentStatus) }}</strong></div>
        <div class="notice">Chuyển đúng số tiền và nội dung hiển thị. Hệ thống xác nhận giao dịch tự động.</div>
      </div></section>
      <section class="card pay-card"><div class="card-head"><h2>{{ bankReady ? 'Quét mã VietQR' : 'Thông tin thanh toán' }}</h2></div><div class="content">
        <template v-if="active && bankReady">
          <div class="qr-stage"><div class="qr-wrap"><img :src="qrUrl" referrerpolicy="no-referrer" alt="Mã QR chuyển khoản" /></div></div>
          <div class="info-row"><span>Ngân hàng</span><strong>{{ transferRecord.bank.bank }}</strong></div>
          <div class="info-row"><span>Chủ tài khoản</span><strong>{{ transferRecord.bank.name }}</strong></div>
          <div class="info-row"><span>Số tài khoản</span><strong>{{ transferRecord.bank.account }} <button class="copy" @click="copy(transferRecord.bank.account)">Chép</button></strong></div>
          <div class="info-row">
					  <span>Nội dung CK</span>
					  <strong>
				    {{ transferContent }}
				    <button class="copy" @click="copy(transferContent)">Chép</button>
					  </strong>
					</div>
          <div class="info-row"><span>Số tiền</span><strong>{{ amount }} đ <button class="copy" @click="copy(transferAmount)">Chép</button></strong></div>
        </template>
        <div v-else-if="active && instruction?.type === 0" class="qr-stage"><div class="qr-wrap"><qrcode-vue :value="instruction.data" :size="240" /></div></div>
        <a v-else-if="active && instruction?.type === 1 && instruction.data" class="btn" :href="instruction.data" rel="noreferrer noopener" referrerpolicy="no-referrer">Tiếp tục thanh toán</a>
        <p v-else-if="active && instruction?.type === -1" class="notice">Đang chờ xử lý thanh toán.</p>
        <p v-else-if="active" class="notice">Không có hướng dẫn thanh toán. Vui lòng quay lại chọn phương thức thanh toán.</p>
        <p v-if="!deadlineValue" class="notice">Không có thời gian hết hạn từ máy chủ; hướng dẫn thanh toán đã được ẩn.</p>
        <p v-else-if="expired" class="notice">Thời gian thanh toán trên trang đã hết. Trạng thái trên máy chủ vẫn có thể thay đổi.</p>
        <div class="status" role="status">{{ statusText(currentStatus) }}</div>
        <div class="timer"><div class="timer-top"><span>Thời gian dự kiến còn lại</span><strong>{{ clock }}</strong></div><div class="bar"><i :style="{ transform: `scaleX(${remaining / 1800})` }"></i></div></div>
        <div class="actions"><button class="btn" :disabled="checking" @click="load(true)">Kiểm tra trạng thái</button><a v-if="standalone" class="btn ghost" :href="selection.type === 'order' ? '/#/payment?trade_no=' + encodeURIComponent(selection.code) : '/payment.html'">Quay lại</a><router-link v-else class="btn ghost" :to="selection.type === 'order' ? { path: '/payment', query: { trade_no: selection.code } } : '/nap-tien'">Quay lại</router-link></div>
      </div></section>
    </main>
    <p class="footer">ZenTunnel Payment · Giao dịch được xác nhận tự động bởi hệ thống.</p>
  </div></div>
</template>
<script setup>
import { ref, computed, watch, onBeforeUnmount } from 'vue';
import { useRoute } from 'vue-router';
import QrcodeVue from 'qrcode.vue';
import { getOrderDetail, getPaymentSession } from '@/api/shop';
import { getDeposit } from '@/api/wallet';
import { formatMoney, formatMoneyUnit } from '@/utils/formatters';
import { getCheckout, clearCheckout } from '@/utils/paymentContext';
import { parseQuery, matches, deadline, timestamp, statusText, parseStatus } from '@/utils/paymentCore';
const route = useRoute();
const standalone = window.location.pathname === '/payment.html';
const selection = ref(null), record = ref(null), instruction = ref(null), paymentSession = ref(null), error = ref(''), now = ref(Date.now()), checking = ref(false);
let generation = 0, ticker, poll;
const deadlineValue = computed(() => {
  const orderDeadline = record.value ? deadline(record.value) : 0;
  return paymentSession.value && orderDeadline ? Math.min(orderDeadline, deadline(paymentSession.value)) : orderDeadline;
});
const currentStatus = computed(() => {
  const status = parseStatus(record.value?.status);
  const sessionStatus = parseStatus(paymentSession.value?.status);
  return [0, 1].includes(status) && sessionStatus !== null && sessionStatus !== 0 ? sessionStatus : status;
});
const transferContent = computed(() =>
  transferRecord.value?.payment_code
    ? `SEVQR ${transferRecord.value.payment_code}`
    : ''
);
const remaining = computed(() => deadlineValue.value ? Math.max(0, Math.min(1800, Math.ceil((deadlineValue.value - now.value) / 1000))) : 0);
const clock = computed(() => deadlineValue.value ? `${String(Math.floor(remaining.value / 60)).padStart(2, '0')}:${String(remaining.value % 60).padStart(2, '0')}` : '--:--');
const expired = computed(() => !!deadlineValue.value && remaining.value === 0);
const active = computed(() => !!deadlineValue.value && !expired.value && currentStatus.value === 0);
const amount = computed(() => paymentSession.value ? formatMoneyUnit(paymentSession.value.total_amount) : selection.value?.type === 'order' ? formatMoney(Number(record.value?.total_amount || 0) + Number(record.value?.handling_amount || 0)) : formatMoneyUnit(record.value?.amount));
const transferAmount = computed(() => {
  const value = selection.value?.type === 'deposit' ? record.value?.amount : paymentSession.value?.total_amount;
  return typeof value === 'number' || (typeof value === 'string' && /^\d+$/.test(value)) ? Number(value) : 0;
});
const bankReady = computed(() => !!transferRecord.value?.bank?.bank && transferRecord.value?.bank?.account && transferRecord.value?.payment_code && Number.isSafeInteger(transferAmount.value) && transferAmount.value > 0);
const qrUrl = computed(() => 'https://qr.sepay.vn/img?' + new URLSearchParams({
  bank: transferRecord.value.bank.bank,
  acc: transferRecord.value.bank.account,
  amount: String(transferAmount.value),
  des: transferContent.value,
  template: 'compact'
}));
async function copy(value) { if (!active.value || Date.now() >= deadlineValue.value) return; try { await navigator.clipboard.writeText(String(value)); } catch (_) { error.value = 'Không thể sao chép.'; } }
function validSession(data, code) {
  const text = value => typeof value === 'string' && !!value.trim();
  const amount = data?.total_amount;
  const numeric = typeof amount === 'number' || (typeof amount === 'string' && /^\d+$/.test(amount));
  return data?.trade_no === code && numeric && Number.isSafeInteger(Number(amount)) && Number(amount) > 0 &&
    text(data.bank?.bank) && text(data.bank?.account) && text(data.bank?.name) && text(data.payment_code) &&
    text(data.session_id) && parseStatus(data.status) !== null &&
    timestamp(data.created_at) > 0 && timestamp(data.expires_at) > timestamp(data.created_at) && deadline(data) > 0;
}
async function load(manual = false) {
  if (!selection.value || checking.value) return;
  const id = generation, selected = selection.value;
  checking.value = true;
  try {
    const response = await (selected.type === 'order' ? getOrderDetail(selected.code) : getDeposit(selected.code));
    if (id !== generation) return;
    if (!matches(selected.type, selected.code, response?.data)) { record.value = null; paymentSession.value = null; instruction.value = null; clearCheckout(selected.code); error.value = 'Mã giao dịch không khớp với dữ liệu máy chủ.'; return; }
    record.value = response.data; error.value = '';
    if (selected.type === 'order' && instruction.value?.local) {
      const local = instruction.value;
      if (getCheckout(selected.code)?.session !== local.session || !local.session) {
        paymentSession.value = null; instruction.value = null; clearCheckout(selected.code);
        error.value = 'Phiên thanh toán không khả dụng. Vui lòng chọn lại phương thức thanh toán.'; return;
      }
      if ([0, 1].includes(parseStatus(record.value.status))) {
        paymentSession.value = null;
        try {
          const sessionResponse = await getPaymentSession(selected.code, local.session);
          if (id !== generation) return;
          if (getCheckout(selected.code)?.session !== local.session || sessionResponse?.data?.session_id !== local.session || !validSession(sessionResponse?.data, selected.code)) throw new Error('Invalid session');
          paymentSession.value = sessionResponse.data;
        } catch (_) {
          if (id !== generation) return;
          paymentSession.value = null; instruction.value = null; clearCheckout(selected.code);
          error.value = 'Phiên thanh toán không khả dụng. Vui lòng chọn lại phương thức thanh toán.';
        }
      }
    }
  } catch (err) { if (id === generation) { if ([401, 403].includes(err?.response?.status)) { record.value = null; paymentSession.value = null; instruction.value = null; clearCheckout(selected.code); } error.value = [401, 403].includes(err?.response?.status) ? 'Phiên đăng nhập không hợp lệ hoặc không có quyền xem giao dịch.' : manual ? 'Không kiểm tra được trạng thái.' : 'Không tải được giao dịch.'; } }
  finally { if (id === generation) checking.value = false; }
}
watch(() => route.fullPath, () => {
  generation++; clearInterval(ticker); clearInterval(poll); if (selection.value?.type === 'order') clearCheckout(selection.value.code); checking.value = false; record.value = null; paymentSession.value = null; instruction.value = null; now.value = Date.now();
  selection.value = parseQuery(route.query);
  if (!selection.value) { error.value = 'Loại hoặc mã giao dịch không hợp lệ.'; return; }
  if (standalone && !localStorage.getItem('token')) { error.value = 'Vui lòng đăng nhập để xem giao dịch.'; return; }
  error.value = '';
  if (selection.value.type === 'order') instruction.value = getCheckout(selection.value.code);
  load(); ticker = setInterval(() => { now.value = Date.now(); }, 1000);
  poll = setInterval(() => { if (!document.hidden && (!record.value || [0, 1].includes(parseStatus(record.value.status)))) load(); }, 5000);
}, { immediate: true });
onBeforeUnmount(() => { generation++; clearInterval(ticker); clearInterval(poll); if (selection.value?.type === 'order') clearCheckout(selection.value.code); record.value = null; paymentSession.value = null; instruction.value = null; });
</script>

<style scoped>

.payment-page{color-scheme:dark;--bg:#060d1b;--surface:#0e1b30;--raised:#13243e;--line:#1f3250;--muted:#8fa3bf;--text:#eef5ff;--blue:#3b82f6;--cyan:#38d5f8;--green:#34d399;--amber:#fbbf24;--red:#fb7185}
.payment-page *{box-sizing:border-box}

.payment-page{margin:0;min-height:100vh;color:var(--text);font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;padding:calc(24px + env(safe-area-inset-top,0px)) 16px calc(40px + env(safe-area-inset-bottom,0px));
background:radial-gradient(circle at 50% -140px,transparent 0 120px,#38d5f810 121px 122px,transparent 123px 200px,#38d5f80c 201px 202px,transparent 203px 290px,#38d5f808 291px 292px,transparent 293px 400px,#38d5f806 401px 402px,transparent 403px),radial-gradient(700px 380px at 50% -8%,#123667 0%,transparent 70%),var(--bg)}
.wrap{max-width:980px;margin:auto}
.payment-page :focus-visible{outline:2px solid var(--cyan);outline-offset:2px;border-radius:8px}

.brand{display:flex;align-items:center;justify-content:space-between;margin:0 0 34px}
.brand-left{display:flex;align-items:center;gap:12px;font-weight:800;letter-spacing:2px;font-size:15px}
.logo{width:40px;height:40px;border-radius:12px;background:linear-gradient(140deg,#2563eb,#38d5f8);display:grid;place-items:center;box-shadow:0 0 0 1px #ffffff22 inset,0 10px 30px #2563eb55}
.logo svg{width:22px}
.secure{display:flex;align-items:center;gap:7px;font-size:13px;color:#a9d4ff;border:1px solid #23466d;border-radius:99px;padding:8px 14px;background:#0a1f38cc}
.secure svg{width:14px;height:14px;color:var(--green)}

.payment-page h1{font-size:clamp(28px,4.6vw,42px);letter-spacing:-1.2px;line-height:1.1;margin:0 0 12px;text-align:center;font-weight:800}
.intro{text-align:center;color:var(--muted);margin:0 auto 34px;font-size:15px;max-width:44ch;line-height:1.65}

.layout{display:grid;grid-template-columns:minmax(0,1fr) minmax(320px,.95fr);gap:22px;align-items:start}
.card{border-radius:26px;overflow:hidden}
.card.order{background:linear-gradient(180deg,#0d1a2f99,#0a1526cc);border:1px solid var(--line);border-radius:26px 26px 26px 10px}
.card.pay-card{background:linear-gradient(170deg,#16294a,#0e1c33);border:1px solid #2a4468;box-shadow:0 30px 80px #02081a99,0 0 0 1px #38d5f80f;border-radius:26px 26px 10px 26px}
.card-head{padding:20px 24px 4px}
.card-head h2{font-size:16px;margin:0;font-weight:700;color:#cfe3ff}
.content{padding:18px 24px 26px}

.amount-label{font-size:13px;color:var(--muted);font-weight:600}
.amount-row{display:flex;align-items:center;gap:14px;margin:6px 0 22px;flex-wrap:wrap}
.amount{font-size:clamp(38px,7vw,52px);letter-spacing:-2px;font-weight:800;color:#fff;font-variant-numeric:tabular-nums;line-height:1}

.info-row{display:flex;justify-content:space-between;align-items:center;gap:16px;padding:14px 0;border-top:1px solid #1b2d48;font-size:14px}
.info-row>span{color:var(--muted);flex:none}
.info-row strong{text-align:right;overflow-wrap:anywhere;font-weight:600}
.mono{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.3px}
.pay-card .info-row{border-top-color:#223a5c}

.copy-row{display:flex;align-items:center;gap:10px;min-width:0}
.copy{flex:none;border:1px solid #35557d;background:#16304f;color:#bfe0ff;border-radius:99px;padding:6px 13px;font:inherit;font-size:13px;font-weight:600;cursor:pointer;transition:background .15s,color .15s,border-color .15s}
.copy:hover{background:#1e406a}
.copy.done{background:#0f3a2d;border-color:#1c6b50;color:#8bf0c5}

.notice{font-size:13px;color:#a3b6cf;line-height:1.7;margin:18px 0 0;padding:14px 16px;background:#071322;border-left:3px solid var(--amber);border-radius:4px 12px 12px 4px}
.notice b{color:#fff}

.qr-stage{padding:14px;margin:6px auto 18px;width:min(100%,300px)}
.qr-wrap{background:#fff;border-radius:16px;padding:14px;position:relative;box-shadow:0 0 60px #38d5f833,0 14px 40px #0006}
.qr-wrap img{display:block;width:100%;aspect-ratio:1;object-fit:contain}
.qr-wrap::before{content:"";position:absolute;inset:-12px;pointer-events:none;border-radius:10px;
background:
linear-gradient(var(--cyan),var(--cyan)) top left/26px 3px,linear-gradient(var(--cyan),var(--cyan)) top left/3px 26px,
linear-gradient(var(--cyan),var(--cyan)) top right/26px 3px,linear-gradient(var(--cyan),var(--cyan)) top right/3px 26px,
linear-gradient(var(--cyan),var(--cyan)) bottom left/26px 3px,linear-gradient(var(--cyan),var(--cyan)) bottom left/3px 26px,
linear-gradient(var(--cyan),var(--cyan)) bottom right/26px 3px,linear-gradient(var(--cyan),var(--cyan)) bottom right/3px 26px;background-repeat:no-repeat}
.qr-wrap::after{content:"";position:absolute;left:10px;right:10px;top:10px;height:2px;border-radius:2px;background:linear-gradient(90deg,transparent,var(--cyan),transparent);box-shadow:0 0 14px 2px #38d5f899;animation:scan 3.2s ease-in-out infinite;pointer-events:none}
@keyframes scan{0%,100%{transform:translateY(0);opacity:0}10%,90%{opacity:1}50%{transform:translateY(calc(100% * 0 + var(--h,250px)))}}
.qr-wrap.loading::after,.qr-wrap.expired::after,.qr-wrap.dead::after{display:none}
.qr-wrap.paid::after{animation:none;inset:0;left:0;right:0;top:0;height:auto;border-radius:16px;background:#ffffffeb;box-shadow:none;display:grid;place-items:center;content:"✓";color:#10b981;font-size:96px;font-weight:800;opacity:1}
.qr-placeholder{color:#3a4a63;aspect-ratio:1;display:grid;place-items:center;text-align:center;font-weight:600;font-size:13px;line-height:1.5;padding:8px}
.qr-placeholder svg{width:84px;height:84px;opacity:.55;margin-bottom:8px}
.qr-wrap.loading .qr-placeholder{animation:fade 1.4s ease-in-out infinite}
.qr-wrap.expired img,.qr-wrap.dead img{opacity:.12;filter:blur(3px)}
.qr-wrap.dead .qr-expired{display:grid}
.qr-expired{position:absolute;inset:0;display:none;place-items:center;text-align:center;color:#17243a;font-weight:800;font-size:15px;padding:20px}
.qr-wrap.expired .qr-expired{display:grid}
@keyframes fade{50%{opacity:.4}}

.scan-note{text-align:center;color:var(--muted);font-size:13px;margin:0 0 14px}

.status{display:flex;align-items:center;justify-content:center;gap:10px;padding:13px;margin-top:18px;border:1px solid #2a5584;background:#0a2442;border-radius:99px;color:#b4d9ff;font-weight:700;font-size:14px;transition:background .3s,border-color .3s,color .3s}
.dot{width:8px;height:8px;border-radius:50%;background:var(--amber);box-shadow:0 0 0 5px #fbbf2420;animation:pulse 1.5s infinite;flex:none}
@keyframes pulse{50%{opacity:.35}}
.status.paid{color:#8bf0c5;border-color:#176044;background:#08291f}
.status.paid .dot{background:var(--green);animation:none;box-shadow:0 0 0 5px #34d39922}
.status.failed{color:#ffabb8;border-color:#743347;background:#2c1420}
.status.failed .dot{background:var(--red);animation:none;box-shadow:0 0 0 5px #fb718522}

.timer{margin-top:18px;color:var(--muted);font-size:13px}
.timer-top{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:9px}
.timer strong{color:#fff;font-size:22px;font-weight:700;font-variant-numeric:tabular-nums;letter-spacing:-.5px}
.bar{height:4px;border-radius:99px;background:#1a2e4c;overflow:hidden}
.bar i{display:block;height:100%;width:100%;background:linear-gradient(90deg,#2563eb,#38d5f8);transform-origin:left;transition:transform 1s linear,background .4s}
.bar.warn i{background:var(--amber)}
.bar.danger i{background:var(--red)}

.actions{display:grid;gap:10px;margin-top:22px}
.btn{display:block;width:100%;text-align:center;text-decoration:none;border:0;border-radius:14px;padding:16px;background:linear-gradient(100deg,#2f6df0,#0ea5c9);color:#fff;font:inherit;font-weight:700;font-size:16px;cursor:pointer;box-shadow:0 10px 30px #2563eb44;transition:transform .12s,opacity .2s,box-shadow .2s}
.btn:hover{box-shadow:0 12px 34px #2563eb66}
.btn:active{transform:scale(.98)}
.btn:disabled{opacity:.5;cursor:default;box-shadow:none}
.btn.ghost{background:#12253f;border:1px solid #2f4d73;box-shadow:none;color:#c4e0ff}
.btn[hidden]{display:none}

.error{display:none;gap:12px;align-items:center;justify-content:space-between;padding:14px 16px;border-radius:14px;background:#2c1420;color:#ffc2cc;border:1px solid #713044;font-size:14px;line-height:1.55;margin-bottom:18px}
.error.show{display:flex}
.error button{flex:none;border:1px solid #8f4358;background:#4a2231;color:#ffd5db;border-radius:99px;padding:8px 14px;font:inherit;font-weight:700;cursor:pointer}
.error button[hidden]{display:none}

.toast{position:fixed;left:50%;bottom:calc(20px + env(safe-area-inset-bottom,0px));transform:translate(-50%,20px);background:#13294a;border:1px solid #2f5584;color:#dcecff;padding:12px 18px;border-radius:99px;font-size:14px;box-shadow:0 12px 40px #0008;opacity:0;pointer-events:none;transition:opacity .2s,transform .2s;max-width:calc(100% - 32px);text-align:center;z-index:10}
.toast.show{opacity:1;transform:translate(-50%,0)}

.footer{text-align:center;color:#62768f;font-size:12px;margin:28px 0 0}
.skeleton{display:inline-block;width:7ch;height:.8em;border-radius:8px;background:#1b2e49;animation:fade 1.4s ease-in-out infinite;vertical-align:middle}

@media(max-width:720px){
  .payment-page{padding-left:12px;padding-right:12px}
  .brand{margin-bottom:24px}
  .intro{margin-bottom:24px}
  .layout{grid-template-columns:1fr}
  .pay-card{order:-1}
  .card-head{padding:18px 18px 2px}
  .content{padding:16px 18px 22px}
  .secure span{display:none}
  .secure{padding:9px}
}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}

.brand span{color:#60a5fa}.qr-wrap canvas{display:block;max-width:100%;height:auto;margin:auto}.amount{margin:8px 0 22px}
</style>
