<template>
  <div class="zt-pay">
    <div class="wrap">
      <header>
        <div class="name">ZEN<span>TUNEL</span></div>
        <div class="lang">🇻🇳 VI</div>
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

      <!-- QR + trạng thái -->
      <section class="panel">
        <div class="top">
          <h1>Quét QR để thanh toán</h1>

          <div :class="['qr', state !== 'pending' ? state : '']">
            <div class="qr-label">VIETQR PAYMENT</div>
            <div class="qr-box">
              <canvas ref="qr" class="qr-canvas" width="330" height="330" aria-label="Mã QR minh họa"></canvas>
              <div class="scan"></div>
              <div class="veil">{{ paid ? '✅' : '⏱' }}</div>
            </div>
            <div class="qr-note">MÃ QR MINH HỌA • CHƯA DÙNG ĐỂ CHUYỂN TIỀN</div>
          </div>

          <div class="amount-chip">
            <small>SỐ TIỀN CẦN THANH TOÁN</small>
            <b>{{ amountText }}</b>
          </div>

          <div :class="['status', state]" role="status" aria-live="polite">
            <template v-if="state === 'pending'"><i class="pulse"></i><span>Đang chờ thanh toán</span></template>
            <template v-else-if="state === 'paid'"><span>✓</span><span>Thành công • Đang về trang chủ…</span></template>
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
            <div><b>{{ order.name }}</b></div>
            <span class="tag">{{ order.duration }}</span>
          </div>

          <div class="grid">
            <div class="cell">
              <div class="label">Thời gian tạo</div>
              <div class="value">{{ order.created }}</div>
            </div>
            <div class="cell">
              <div class="label">Mã giao dịch</div>
              <div class="value mono small">{{ order.trade }}</div>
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
          Vui lòng chuyển khoản đúng số tiền và nội dung để hệ thống tự động xác nhận.<br />
          Gặp sự cố?

          <a href="#" @click.prevent="support">Hỗ trợ ZENTUNEL</a>

        </div>
      </section>

      <!-- Thanh xem thử: đặt DEMO = false để ẩn -->
      <div v-if="demo" class="demo">
        <span>Bản xem trước — chưa kết nối ngân hàng/API</span>
        <select :value="planKey" @change="applyOrder({ plan: $event.target.value })">
          <option v-for="(p, k) in plans" :key="k" :value="k">Gói {{ p.label }}</option>
        </select>
        <select :value="state" @change="setState($event.target.value)">
          <option value="pending">Đang chờ thanh toán</option>
          <option value="paid">Đã thanh toán</option>
          <option value="expired">Đơn hàng hết hạn</option>
        </select>
      </div>
    </div>

    <div :class="['toast', { show: toastShow }]">{{ toast }}</div>
  </div>
</template>

<script>
const DEMO = true; // đặt false khi chạy thật: tự kiểm tra đơn và tự về trang chủ
const HOME_PATH = '/';
const GO_HOME_DELAY = 2200; // ms sau khi thanh toán xong
const TOTAL = 30 * 60; // thời hạn giao dịch (giây)
const POLL_MS = 5000;

// Danh sách gói — sửa cho khớp gói thật của panel.
const PLANS = {

  basic: { label: 'Basic', name: 'ZENTUNEL BASIC', price: 19900, duration: '1 tháng' },
  plus: { label: 'Plus', name: 'ZENTUNEL PLUS', price: 49900, duration: '3 tháng' },
  pro: { label: 'Pro', name: 'ZENTUNEL PRO', price: 149000, duration: '12 tháng' }

};

const pad = n => String(n).padStart(2, '0');
const rnd = (a, b) => String(Math.floor(Math.random() * (b - a)) + a);

export default {
  name: 'CheckoutSuccess',

  data() {
    return {
      demo: DEMO,
      plans: PLANS,
      state: 'pending', // pending | paid | expired
      seconds: TOTAL,
      planKey: 'basic',
      order: { name: '', duration: '', price: 0, created: '', trade: '', memo: '' },
      bank: { name: 'VietinBank', owner: 'HÀ ANH TÚ', account: '105876958839' },
      copied: '',
      toast: '',
      toastShow: false
    };
  },

  computed: {
    paid() {
      return this.state === 'paid';
    },
    mm() {
      return pad(Math.floor(this.seconds / 60));
    },
    ss() {
      return pad(this.seconds % 60);
    },
    progress() {
      return (this.seconds / TOTAL) * 100;
    },
    amountText() {
      return Number(this.order.price).toLocaleString('vi-VN') + 'đ';
    },
    fields() {
      return [
        { key: 'bank', label: 'Ngân hàng', value: this.bank.name },
        { key: 'owner', label: 'Chủ tài khoản', value: this.bank.owner },
        { key: 'account', label: 'Số tài khoản', value: this.bank.account, mono: true },
        { key: 'memo', label: 'Nội dung chuyển khoản', value: this.order.memo, mono: true }
      ];
    }
  },

  created() {
    const q = (this.$route && this.$route.query) || {};
    const fromUrl = new URLSearchParams(window.location.search);
    this.applyOrder({
      plan: q.plan || fromUrl.get('plan'),
      trade: q.order_id || q.trade_no || fromUrl.get('order_id') || fromUrl.get('trade_no') || ''
    });
  },

  mounted() {
    this.drawDemoQR();
    this._tick = setInterval(this.onTick, 1000);
    if (!DEMO) this._poll = setInterval(this.checkPaid, POLL_MS);
  },

  beforeDestroy() {
    this.cleanup();
  },
  // Vue 3
  beforeUnmount() {
    this.cleanup();
  },

  methods: {
    cleanup() {
      clearInterval(this._tick);
      clearInterval(this._poll);
      clearTimeout(this._goTimer);
      clearTimeout(this._toastTimer);
      clearTimeout(this._copyTimer);
    },

    // Điền thông tin đơn theo gói.
    // Khi nối API: this.applyOrder({ plan, price, duration, memo, trade, created, name })
    applyOrder(o = {}) {
      const key = PLANS[o.plan] ? o.plan : 'basic';
      const p = PLANS[key];
      const d = o.created ? new Date(o.created) : new Date();
      this.planKey = key;
      this.order = {
        name: o.name || p.name,
        duration: o.duration || p.duration,
        price: o.price != null ? o.price : p.price,
        created: `${pad(d.getHours())}:${pad(d.getMinutes())} ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`,
        trade:
          o.trade ||
          `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}${pad(d.getHours())}${pad(d.getMinutes())}${rnd(1e11, 1e12)}`,
        memo: o.memo || 'ZENU' + rnd(10000, 99999)
      };
    },

    setState(s) {
      this.state = s;
      clearTimeout(this._goTimer);
      if (s === 'paid') this._goTimer = setTimeout(this.goHome, GO_HOME_DELAY);
      if (s === 'expired') this.seconds = 0;
      if (s === 'pending' && this.seconds <= 0) this.seconds = TOTAL;
    },

    onTick() {
      if (this.state !== 'pending') return;
      this.seconds -= 1;
      if (this.seconds <= 0) this.setState('expired');
    },

    // TODO: chỉnh endpoint/điều kiện theo API thật của panel.
    // Đang giả định kiểu V2Board: status === 3 là đã thanh toán.
    async checkPaid() {
      if (this.state !== 'pending' || !this.order.trade) return;
      try {
        const res = await fetch(
          `/api/v1/user/order/detail?trade_no=${encodeURIComponent(this.order.trade)}`,
          { credentials: 'include' }
        );
        if (!res.ok) return;
        const json = await res.json();
        if (json && json.data && json.data.status === 3) this.setState('paid');
      } catch (e) {
        /* thử lại ở lần poll sau */
      }
    },

    goHome() {
      if (DEMO) return this.showToast('Demo: sẽ tự chuyển về trang chủ');
      if (this.$router) this.$router.push(HOME_PATH);
      else window.location.replace(HOME_PATH);
    },

    support() {
      // Thay bằng kênh hỗ trợ thật (Telegram, Zalo, trang liên hệ...)

      this.showToast('Thay liên kết này bằng kênh hỗ trợ ZEN TUNEL');

    },

    showToast(msg) {
      this.toast = msg;
      this.toastShow = true;
      clearTimeout(this._toastTimer);
      this._toastTimer = setTimeout(() => (this.toastShow = false), 1700);
    },

    copy(f) {
      const text = String(f.value).trim();
      const done = () => {
        this.copied = f.key;
        this.showToast('Đã sao chép thông tin');
        clearTimeout(this._copyTimer);
        this._copyTimer = setTimeout(() => (this.copied = ''), 1500);
      };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(done).catch(() => this.fallbackCopy(text, done));
      } else {
        this.fallbackCopy(text, done);
      }
    },

    fallbackCopy(text, done) {
      const el = document.createElement('textarea');
      el.value = text;
      el.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(el);
      el.select();
      try {
        document.execCommand('copy');
        done();
      } catch (e) {
        this.showToast('Không thể sao chép');
      }
      document.body.removeChild(el);
    },

    // QR trang trí để xem bố cục — KHÔNG phải mã thanh toán hợp lệ.
    // Khi có QR thật (VietQR), thay canvas này bằng <img :src="qrUrl">.
    drawDemoQR() {
      const c = this.$refs.qr;
      if (!c) return;
      const ctx = c.getContext('2d');
      const n = 41;
      const cell = c.width / n;
      let seed = 29433;
      const rand = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
      const m = Array.from({ length: n }, () => Array(n).fill(false));
      const finder = (x, y) => {
        for (let j = 0; j < 7; j++) {
          for (let i = 0; i < 7; i++) {
            m[y + j][x + i] = i === 0 || i === 6 || j === 0 || j === 6 || (i >= 2 && i <= 4 && j >= 2 && j <= 4);
          }
        }
      };
      finder(1, 1);
      finder(n - 8, 1);
      finder(1, n - 8);
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          if ((x < 9 && y < 9) || (x > n - 10 && y < 9) || (x < 9 && y > n - 10)) continue;
          m[y][x] = rand() > 0.49;
        }
      }
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#0f1b33';
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          if (m[y][x]) ctx.fillRect(Math.floor(x * cell), Math.floor(y * cell), Math.ceil(cell), Math.ceil(cell));
        }
      }
      ctx.fillStyle = '#fff';
      ctx.fillRect(c.width / 2 - 24, c.height / 2 - 24, 48, 48);
      const g = ctx.createLinearGradient(0, 0, c.width, c.height);
      g.addColorStop(0, '#1d4ed8');
      g.addColorStop(1, '#38bdf8');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(c.width / 2, c.height / 2, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 21px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Z', c.width / 2, c.height / 2 + 1);
    }
  }
};
</script>

<style scoped>
.zt-pay {
  --navy: #0a2559; --text: #16356b; --muted: #6f86ad; --line: #dde8fa;
  --card: #fff; --soft: #f2f7ff; --bg: #e8f1ff;
  --blue: #2563eb; --sky: #38bdf8;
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

header { display: flex; align-items: center; justify-content: space-between; margin: 4px 2px 20px; }
.name { font-weight: 900; font-size: 22px; letter-spacing: 0.4px; color: var(--navy); line-height: 1; }
.name span { background: var(--grad); -webkit-background-clip: text; background-clip: text; color: transparent; }
.lang { background: var(--card); border: 1px solid var(--line); border-radius: 999px; padding: 8px 14px; font-weight: 800; font-size: 13px; box-shadow: 0 4px 14px #0001; }

.steps { display: flex; align-items: center; margin: 0 4px 18px; font-size: 12px; font-weight: 800; color: var(--muted); }
.step { display: flex; align-items: center; gap: 8px; white-space: nowrap; }
.step i { width: 24px; height: 24px; border-radius: 50%; display: grid; place-items: center; font-style: normal; font-size: 12px; background: var(--card); border: 1px solid var(--line); }
.step.on, .step.done { color: var(--blue); }
.step.on i, .step.done i { background: var(--grad); color: #fff; border: 0; box-shadow: 0 4px 12px #2563eb55; }
.bar { flex: 1; height: 4px; margin: 0 8px; background: var(--line); border-radius: 4px; min-width: 12px; position: relative; overflow: hidden; }
.bar i { position: absolute; inset: 0; width: 0; background: var(--grad); border-radius: 4px; transition: width 0.6s cubic-bezier(0.2, 0.8, 0.2, 1); }
.bar.full i { width: 100%; }

.panel { background: var(--card); border: 1px solid var(--line); border-radius: 28px; box-shadow: var(--shadow); overflow: hidden; margin-bottom: 18px; }
.top { padding: 30px 22px 26px; text-align: center; background: linear-gradient(180deg, var(--soft), var(--card)); }
h1 { font-size: clamp(24px, 6vw, 31px); letter-spacing: -0.8px; margin: 0 0 8px; color: var(--navy); }

.qr { width: min(100%, 300px); margin: 26px auto 16px; padding: 16px; background: #fff; border-radius: 24px; position: relative; box-shadow: 0 0 0 1px #e4eaf4, 0 22px 40px -18px #2563eb55; }
.qr::before { content: ''; position: absolute; inset: -2px; border-radius: 26px; padding: 2px; background: var(--grad); -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor; mask-composite: exclude; opacity: 0.9; }
.qr-label { font-size: 11px; font-weight: 900; letter-spacing: 2.5px; color: #1e4fb8; margin-bottom: 10px; }
.qr-box { position: relative; border-radius: 10px; overflow: hidden; }
.qr-canvas { display: block; width: 100%; aspect-ratio: 1; image-rendering: pixelated; transition: filter 0.4s; }
.scan { position: absolute; left: 0; right: 0; height: 46px; top: -46px; background: linear-gradient(180deg, transparent, #38bdf866, transparent); border-bottom: 2px solid #38bdf8; animation: scan 2.8s ease-in-out infinite; }
@keyframes scan { to { top: 100%; } }
.veil { position: absolute; inset: 0; display: none; place-items: center; font-size: 46px; background: #ffffffd9; backdrop-filter: blur(3px); }
.qr.paid .veil, .qr.expired .veil { display: grid; }
.qr.paid .scan, .qr.expired .scan { display: none; }
.qr.expired .qr-canvas { filter: grayscale(1) blur(2px); }
.qr-note { font-size: 10.5px; color: #8392a8; margin-top: 10px; letter-spacing: 0.3px; }

.amount-chip { display: inline-flex; flex-direction: column; gap: 2px; margin: 2px 0 18px; }
.amount-chip small { font-size: 11px; font-weight: 800; letter-spacing: 1.5px; color: var(--muted); }
.amount-chip b { font-size: 34px; letter-spacing: -1px; background: var(--grad); -webkit-background-clip: text; background-clip: text; color: transparent; }

.status { display: flex; align-items: center; justify-content: center; gap: 10px; padding: 13px 18px; border-radius: 14px; font-weight: 850; font-size: 14px; border: 1px solid; margin: 0 auto; max-width: 340px; transition: 0.3s; }
.status.pending { color: var(--wait); background: var(--wait-bg); border-color: var(--wait-bd); }
.status.paid { color: var(--ok); background: var(--ok-bg); border-color: var(--ok-bd); }
.status.expired { color: var(--bad); background: var(--bad-bg); border-color: var(--bad-bd); }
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
.field .value { font-size: 16px; }
.mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing: 0.5px; }
.copy { flex: none; display: inline-flex; align-items: center; gap: 6px; border: 1px solid var(--wait-bd); background: var(--wait-bg); color: var(--wait); height: 38px; padding: 0 12px; border-radius: 12px; font-weight: 800; font-size: 12px; font-family: inherit; cursor: pointer; transition: 0.2s; }
.copy svg { width: 15px; height: 15px; }
.copy:active { transform: scale(0.95); }
.copy.ok { background: var(--ok-bg); border-color: var(--ok-bd); color: var(--ok); }
.help { text-align: center; color: var(--muted); font-size: 12.5px; line-height: 1.75; padding: 10px 20px 24px; }
.help a { color: var(--blue); text-decoration: none; font-weight: 800; }

.toast { position: fixed; left: 50%; bottom: max(24px, env(safe-area-inset-bottom)); transform: translate(-50%, 20px); opacity: 0; pointer-events: none; background: #0f2547; color: #fff; padding: 12px 18px; border-radius: 14px; font-size: 13px; font-weight: 750; box-shadow: 0 12px 30px #0f254755; transition: 0.25s; z-index: 50; }
.toast.show { opacity: 1; transform: translate(-50%, 0); }
.demo { flex-wrap: wrap; display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 12px 15px; border: 1px dashed var(--line); border-radius: 16px; color: var(--muted); font-size: 12px; }
.demo select { border: 1px solid var(--line); border-radius: 10px; padding: 8px; background: var(--card); color: var(--text); font-weight: 700; font-family: inherit; }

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
