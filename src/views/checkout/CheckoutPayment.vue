<template>
  <div class="zt-pay">
    <div class="wrap">
      <header>
        <div class="name">ZEN<span>TUNEL</span></div>
      </header>

      <!-- Thanh bước -->
      <div class="steps">
        <div class="step done"><i>✓</i><span>Chọn gói</span></div>
        <div class="bar full"><i></i></div>
        <div :class="['step', paid ? 'done' : 'on']">
          <i>{{ paid ? '✓' : '2' }}</i><span>Thanh toán</span>
        </div>
        <div :class="['bar', { full: paid }]"><i></i></div>
        <div :class="['step', { on: paid }]"><i>3</i><span>Hoàn tất</span></div>
      </div>

      <div v-if="loading" class="panel state-box">Đang tải đơn hàng…</div>

      <div v-else-if="error" class="panel state-box">
        <p>{{ error }}</p>
        <button type="button" class="btn" @click="load">Thử lại</button>
      </div>

      <template v-else-if="order">
        <!-- QR + trạng thái -->
        <section class="panel">
          <div class="top">
            <h1>Quét QR để thanh toán</h1>

            <div :class="['qr', state !== 'pending' ? state : '']">
              <div class="qr-label">VIETQR PAYMENT</div>
              <div class="qr-box">
                <img v-if="qrUrl" :src="qrUrl" alt="Mã QR thanh toán" class="qr-img" />
                <div class="scan"></div>
                <div class="veil">{{ paid ? '✅' : '⏱' }}</div>
              </div>
            </div>

            <div class="amount-chip">
              <small>SỐ TIỀN CẦN THANH TOÁN</small>
              <b>{{ amountText }}</b>
            </div>

            <div :class="['status', state]" role="status" aria-live="polite">
              <template v-if="state === 'pending'"><i class="pulse"></i><span>Đang chờ thanh toán</span></template>
              <template v-else-if="state === 'paid'"><span>✓</span><span>Thanh toán thành công • Đang chuyển trang…</span></template>
              <template v-else-if="state === 'canceled'"><span>!</span><span>Đơn hàng đã bị hủy</span></template>
              <template v-else><span>!</span><span>Đơn hàng đã hết hạn</span></template>
            </div>
          </div>

          <div class="timer">
            <div class="timer-row">
              <span>Giao dịch hết hạn sau</span>
              <div class="clock"><span>{{ mm }}</span>:<span>{{ ss }}</span></div>
            </div>
            <div class="track"><i :style="{ width: progress + '%' }"></i></div>
          </div>
        </section>

        <!-- Thông tin đơn hàng -->
        <section class="panel">
          <div class="details">
            <h2 class="title">Thông tin đơn hàng</h2>

            <div class="plan">
              <div><b>{{ planName }}</b></div>
              <span v-if="periodText" class="tag">{{ periodText }}</span>
            </div>

            <div class="grid">
              <div class="cell">
                <div class="label">Thời gian tạo</div>
                <div class="value">{{ createdText }}</div>
              </div>
              <div class="cell">
                <div class="label">Mã đơn hàng</div>
                <div class="value mono small">{{ order.trade_no }}</div>
              </div>
            </div>

            <div v-for="f in fields" :key="f.key" class="field">
              <div>
                <div class="label">{{ f.label }}</div>
                <div :class="['value', { mono: f.mono }]">{{ f.value }}</div>
              </div>
              <button type="button" :class="['copy', { ok: copied === f.key }]" @click="copy(f)">
                <svg v-if="copied !== f.key" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="3" /><path d="M5 15V6a2 2 0 0 1 2-2h8" /></svg>
                <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7" /></svg>
                {{ copied === f.key ? 'Đã chép' : 'Chép' }}
              </button>
            </div>
          </div>

          <div class="help">
            Chuyển khoản đúng số tiền và đúng nội dung. Hệ thống tự kiểm tra mỗi {{ POLL_MS / 1000 }} giây và kích hoạt gói sau 1–2 phút.
          </div>

          <div class="actions">
            <button v-if="state === 'pending'" type="button" class="btn" :disabled="checking" @click="check(true)">
              {{ checking ? 'Đang kiểm tra...' : 'Tôi đã chuyển khoản' }}
            </button>
            <button v-else-if="state !== 'paid'" type="button" class="btn" @click="router.push('/shop')">
              Quay lại cửa hàng
            </button>
          </div>
        </section>
      </template>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useToast } from '@/composables/useToast';
import {
  getOrderDetail,
  checkOrderStatus,
  buildSepayQr,
  isPaidStatus,
  ORDER_STATUS,
  SEPAY_CONFIG as bankInfo
} from '@/api/sepay';

const EXPIRE_SECONDS = 30 * 60; // thời hạn giao dịch
const POLL_MS = 5000; // chu kỳ tự kiểm tra (im lặng)
const GO_SUCCESS_DELAY = 1400; // chờ thanh bước chạy xong rồi sang trang thành công

const PERIODS = {
  month_price: '1 tháng',
  quarter_price: '3 tháng',
  half_year_price: '6 tháng',
  year_price: '12 tháng',
  two_year_price: '24 tháng',
  three_year_price: '36 tháng',
  onetime_price: 'Vĩnh viễn',
  reset_price: 'Reset lưu lượng',
  deposit: 'Nạp tiền'
};

const route = useRoute();
const router = useRouter();
const { showToast } = useToast();

const order = ref(null);
const qrUrl = ref('');
const loading = ref(true);
const error = ref('');
const state = ref('pending'); // pending | paid | expired | canceled
const checking = ref(false);
const seconds = ref(EXPIRE_SECONDS);
const copied = ref('');

let alive = true;
let pollTimer = null;
let tickTimer = null;
let goTimer = null;
let copyTimer = null;

const paid = computed(() => state.value === 'paid');
// Nội dung chuyển khoản: ZEN + ID đơn hàng
const paymentCode = computed(() => {
  const id = Number(order.value?.id || 0);

  if (id <= 0) return '';

  return 'ZEN' + String(id).padStart(3, '0');
});
// Panel lưu tiền theo đơn vị x100 (V2Board): chia 100 để ra đồng
const amount = computed(() => Math.round(Number(order.value?.total_amount || 0)) / 100);
const amountText = computed(() => amount.value.toLocaleString('vi-VN') + 'đ');
const planName = computed(() => order.value?.plan?.name || 'Đơn hàng');
const periodText = computed(() => PERIODS[order.value?.period] || '');
const mm = computed(() => String(Math.floor(seconds.value / 60)).padStart(2, '0'));
const ss = computed(() => String(seconds.value % 60).padStart(2, '0'));
const progress = computed(() => (seconds.value / EXPIRE_SECONDS) * 100);
const createdText = computed(() => {
  const t = order.value?.created_at;
  const d = t ? new Date(Number(t) * 1000) : new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getHours())}:${p(d.getMinutes())} ${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`;
});

const fields = computed(() => [
  { key: 'bank', label: 'Ngân hàng', value: bankInfo.bank },
  { key: 'owner', label: 'Chủ tài khoản', value: bankInfo.name },
  { key: 'account', label: 'Số tài khoản', value: bankInfo.acc, mono: true },
  { key: 'amount', label: 'Số tiền', value: amountText.value, copyValue: String(amount.value), mono: true },
  { key: 'memo', label: 'Nội dung chuyển khoản', value: paymentCode.value ? `SEVQR ${paymentCode.value}` : '', mono: true }
]);

const stopPolling = () => {
  clearInterval(pollTimer);
  clearInterval(tickTimer);
  pollTimer = tickTimer = null;
};

const setPaid = () => {
  if (state.value === 'paid') return;
  state.value = 'paid';
  stopPolling();
  goTimer = setTimeout(() => {
    router.push({ path: '/checkout/success', query: { trade_no: order.value.trade_no } });
  }, GO_SUCCESS_DELAY);
};

const applyStatus = (status) => {
  if (isPaidStatus(status)) setPaid();
  else if (Number(status) === ORDER_STATUS.CANCELED) {
    state.value = 'canceled';
    stopPolling();
  }
};

// Kiểm tra trạng thái. manual = true khi người dùng bấm nút (mới hiện thông báo).
const check = async (manual = false) => {
  if (checking.value || state.value !== 'pending' || !order.value) return;
  checking.value = true;
  try {
    const res = await checkOrderStatus(order.value.trade_no);
    if (!alive) return;
    const st = Number(res?.data);
    applyStatus(st);
    if (manual && state.value === 'pending') {
      showToast('Chưa nhận được giao dịch, đợi thêm ít phút', 'info');
    } else if (manual && state.value === 'canceled') {
      showToast('Đơn hàng đã bị hủy', 'error');
    }
  } catch {
    if (manual) showToast('Không kiểm tra được, thử lại sau', 'error');
  } finally {
    checking.value = false;
  }
};

const startTimers = () => {
  stopPolling();
  const createdAt = Number(order.value?.created_at);
  if (createdAt) {
    const left = EXPIRE_SECONDS - (Date.now() / 1000 - createdAt);
    seconds.value = Math.max(0, Math.min(EXPIRE_SECONDS, Math.floor(left)));
  } else {
    seconds.value = EXPIRE_SECONDS;
  }
  if (seconds.value <= 0) {
    state.value = 'expired';
    return;
  }
  tickTimer = setInterval(() => {
    seconds.value -= 1;
    if (seconds.value <= 0) {
      seconds.value = 0;
      if (state.value === 'pending') state.value = 'expired';
      stopPolling();
    }
  }, 1000);
  pollTimer = setInterval(() => check(false), POLL_MS);
};

const load = async () => {
  const tradeNo = route.query.trade_no;
  if (!tradeNo) return router.push('/shop');
  loading.value = true;
  error.value = '';
  try {
    const res = await getOrderDetail(tradeNo);
		if (!alive) return;

		order.value = res?.data || null;

		if (!order.value?.id) {
		  throw new Error('Không tìm thấy ID đơn hàng');
		}

		qrUrl.value = buildSepayQr({
	  bank: bankInfo.bank,
	  acc: bankInfo.acc,
	  amount: amount.value,
	  des: `SEVQR ${paymentCode.value}`
		});

    state.value = 'pending';
    applyStatus(order.value.status);
    if (state.value === 'pending') startTimers();
  } catch {
    if (alive) error.value = 'Không tải được đơn hàng. Vui lòng thử lại.';
  } finally {
    if (alive) loading.value = false;
  }
};

const copy = async (f) => {
  const text = String(f.copyValue ?? f.value).trim();
  try {
    await navigator.clipboard.writeText(text);
    copied.value = f.key;
    showToast('Đã sao chép', 'success');
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => (copied.value = ''), 1500);
  } catch {
    showToast('Sao chép thủ công: ' + text, 'warning');
  }
};

onMounted(load);

onBeforeUnmount(() => {
  alive = false;
  stopPolling();
  clearTimeout(goTimer);
  clearTimeout(copyTimer);
});
</script>

<style scoped>
.zt-pay {
  --navy: #0a2559; --text: #16356b; --muted: #6f86ad; --line: #dde8fa;
  --card: #fff; --soft: #f2f7ff; --bg: #e8f1ff;
  --blue: #2563eb;
  --grad: linear-gradient(135deg, #1d4ed8, #3b82f6 55%, #38bdf8);
  --shadow: 0 24px 60px -24px #1d4ed860;
  --ok-bg: #ecfdf5; --ok-bd: #a7f0cf; --ok: #067a4e;
  --wait-bg: #eaf2ff; --wait-bd: #b7d2fb; --wait: #1d4ed8;
  --bad-bg: #fff7ed; --bad-bd: #fed7aa; --bad: #b45309;

  box-sizing: border-box;
  min-height: 100vh;
  min-height: 100dvh;
  color: var(--text);
  padding: max(20px, env(safe-area-inset-top)) 16px max(48px, env(safe-area-inset-bottom));
  font-family: Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;
  background:
    radial-gradient(65% 40% at 0% 0%, #1d4ed833, transparent 70%),
    radial-gradient(55% 40% at 100% 18%, #38bdf838, transparent 70%),
    radial-gradient(70% 35% at 50% 100%, #3b82f626, transparent 70%),
    var(--bg);
}
@media (prefers-color-scheme: dark) {
  .zt-pay {
    --navy: #e8f0ff; --text: #dbe7fb; --muted: #8da0bf; --line: #1b3563;
    --card: #0d1c3c; --soft: #091631; --bg: #050c1f;
    --shadow: 0 20px 50px -20px #000a;
    --ok-bg: #06281c; --ok-bd: #0f5a3e; --ok: #4be0a2;
    --wait-bg: #0a1f4a; --wait-bd: #1e4590; --wait: #8dbcff;
    --bad-bg: #2a1807; --bad-bd: #6b3d0f; --bad: #fbbf5c;
  }
}
.zt-pay *, .zt-pay *::before, .zt-pay *::after { box-sizing: border-box; }
.wrap { max-width: 560px; margin: auto; }

header { display: flex; align-items: center; margin: 4px 2px 20px; }
.name { font-weight: 900; font-size: 22px; letter-spacing: 0.4px; color: var(--navy); line-height: 1; }
.name span { background: var(--grad); -webkit-background-clip: text; background-clip: text; color: transparent; }

.steps { display: flex; align-items: center; margin: 0 4px 18px; font-size: 12px; font-weight: 800; color: var(--muted); }
.step { display: flex; align-items: center; gap: 8px; white-space: nowrap; }
.step i { width: 24px; height: 24px; border-radius: 50%; display: grid; place-items: center; font-style: normal; font-size: 12px; background: var(--card); border: 1px solid var(--line); }
.step.on, .step.done { color: var(--blue); }
.step.on i, .step.done i { background: var(--grad); color: #fff; border: 0; box-shadow: 0 4px 12px #2563eb55; }
.bar { flex: 1; height: 4px; margin: 0 8px; background: var(--line); border-radius: 4px; min-width: 12px; position: relative; overflow: hidden; }
.bar i { position: absolute; inset: 0; width: 0; background: var(--grad); border-radius: 4px; transition: width 0.6s cubic-bezier(0.2, 0.8, 0.2, 1); }
.bar.full i { width: 100%; }

.panel { background: var(--card); border: 1px solid var(--line); border-radius: 28px; box-shadow: var(--shadow); overflow: hidden; margin-bottom: 18px; }
.state-box { padding: 40px 22px; text-align: center; color: var(--muted); font-weight: 700; }
.top { padding: 30px 22px 26px; text-align: center; background: linear-gradient(180deg, var(--soft), var(--card)); }
h1 { font-size: clamp(24px, 6vw, 31px); letter-spacing: -0.8px; margin: 0 0 8px; color: var(--navy); }

.qr { width: min(100%, 300px); margin: 26px auto 16px; padding: 16px; background: #fff; border-radius: 24px; position: relative; box-shadow: 0 0 0 1px #e4eaf4, 0 22px 40px -18px #2563eb55; }
.qr::before { content: ''; position: absolute; inset: -2px; border-radius: 26px; padding: 2px; background: var(--grad); -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor; mask-composite: exclude; opacity: 0.9; }
.qr-label { font-size: 11px; font-weight: 900; letter-spacing: 2.5px; color: #1e4fb8; margin-bottom: 10px; }
.qr-box { position: relative; border-radius: 10px; overflow: hidden; }
.qr-img { display: block; width: 100%; aspect-ratio: 1; object-fit: contain; background: #fff; transition: filter 0.4s; }
.scan { position: absolute; left: 0; right: 0; height: 46px; top: -46px; background: linear-gradient(180deg, transparent, #38bdf866, transparent); border-bottom: 2px solid #38bdf8; animation: scan 2.8s ease-in-out infinite; pointer-events: none; }
@keyframes scan { to { top: 100%; } }
.veil { position: absolute; inset: 0; display: none; place-items: center; font-size: 46px; background: #ffffffd9; backdrop-filter: blur(3px); }
.qr.paid .veil, .qr.expired .veil, .qr.canceled .veil { display: grid; }
.qr.paid .scan, .qr.expired .scan, .qr.canceled .scan { display: none; }
.qr.expired .qr-img, .qr.canceled .qr-img { filter: grayscale(1) blur(2px); }

.amount-chip { display: inline-flex; flex-direction: column; gap: 2px; margin: 2px 0 18px; }
.amount-chip small { font-size: 11px; font-weight: 800; letter-spacing: 1.5px; color: var(--muted); }
.amount-chip b { font-size: 34px; letter-spacing: -1px; background: var(--grad); -webkit-background-clip: text; background-clip: text; color: transparent; }

.status { display: flex; align-items: center; justify-content: center; gap: 10px; padding: 13px 18px; border-radius: 14px; font-weight: 850; font-size: 14px; border: 1px solid; margin: 0 auto; max-width: 340px; transition: 0.3s; }
.status.pending { color: var(--wait); background: var(--wait-bg); border-color: var(--wait-bd); }
.status.paid { color: var(--ok); background: var(--ok-bg); border-color: var(--ok-bd); }
.status.expired, .status.canceled { color: var(--bad); background: var(--bad-bg); border-color: var(--bad-bd); }
.pulse { width: 10px; height: 10px; border-radius: 50%; background: currentColor; box-shadow: 0 0 0 0 currentColor; animation: pulse 1.8s infinite; }
@keyframes pulse { 70% { box-shadow: 0 0 0 10px transparent; } 100% { box-shadow: 0 0 0 0 transparent; } }

.timer { padding: 16px 22px 18px; border-top: 1px solid var(--line); }
.timer-row { display: flex; justify-content: space-between; align-items: center; font-size: 13px; font-weight: 750; color: var(--muted); }
.clock { display: flex; align-items: center; gap: 6px; font-size: 20px; font-weight: 900; color: var(--navy); font-variant-numeric: tabular-nums; }
.clock span { background: var(--soft); border: 1px solid var(--line); padding: 6px 10px; border-radius: 10px; min-width: 42px; text-align: center; }
.track { height: 6px; border-radius: 6px; background: var(--line); margin-top: 14px; overflow: hidden; }
.track i { display: block; height: 100%; background: var(--grad); border-radius: 6px; transition: width 1s linear; }

.details { padding: 26px 22px 10px; }
.title { font-size: 21px; letter-spacing: -0.4px; margin: 0 0 18px; color: var(--navy); }
.plan { display: flex; align-items: center; gap: 14px; padding: 15px; border-radius: 18px; background: var(--grad); color: #fff; margin-bottom: 16px; box-shadow: 0 14px 30px -14px #2563eb99; }
.plan b { display: block; font-size: 17px; }
.plan .tag { margin-left: auto; font-size: 12px; font-weight: 900; background: #ffffff2e; padding: 6px 11px; border-radius: 999px; }

.grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 10px; }
.cell, .field { background: var(--soft); border: 1px solid var(--line); border-radius: 16px; padding: 13px 15px; min-width: 0; }
.label { color: var(--muted); font-size: 11.5px; font-weight: 800; margin-bottom: 6px; letter-spacing: 0.3px; }
.value { font-size: 15.5px; font-weight: 850; color: var(--navy); overflow-wrap: anywhere; }
.value.small { font-size: 13px; }
.field { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 10px; }
.field > div:first-child { min-width: 0; }
.field .value { font-size: 16px; }
.mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing: 0.5px; }
.copy { flex: none; display: inline-flex; align-items: center; gap: 6px; border: 1px solid var(--wait-bd); background: var(--wait-bg); color: var(--wait); height: 38px; padding: 0 12px; border-radius: 12px; font-weight: 800; font-size: 12px; font-family: inherit; cursor: pointer; transition: 0.2s; }
.copy svg { width: 15px; height: 15px; }
.copy:active { transform: scale(0.95); }
.copy.ok { background: var(--ok-bg); border-color: var(--ok-bd); color: var(--ok); }
.help { text-align: center; color: var(--muted); font-size: 12.5px; line-height: 1.75; padding: 10px 20px 6px; }

.actions { padding: 10px 22px 24px; }
.btn { width: 100%; height: 50px; border: 0; border-radius: 14px; background: var(--grad); color: #fff; font-weight: 800; font-size: 15px; font-family: inherit; cursor: pointer; box-shadow: 0 10px 24px -10px #2563ebaa; transition: 0.2s; }
.btn:active { transform: scale(0.98); }
.btn:disabled { opacity: 0.6; cursor: default; }
.state-box .btn { max-width: 220px; margin-top: 14px; }

@media (max-width: 460px) {
  .grid { grid-template-columns: 1fr; }
  .step span { display: none; }
  .step.on span { display: inline; }
  .details { padding: 22px 16px 8px; }
  .amount-chip b { font-size: 30px; }
}
@media (prefers-reduced-motion: reduce) {
  .zt-pay *, .zt-pay *::before, .zt-pay *::after { animation: none !important; transition: none !important; }
}
</style>
