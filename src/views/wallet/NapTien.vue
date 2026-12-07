<template>
  <div class="deposit-container">
    <div class="deposit-inner">
      <div class="dashboard-card welcome-card">
        <div class="card-header">
          <h2 class="card-title">{{ t('targetedUi.deposit.title') }}</h2>
        </div>
        <div class="card-body">
          <p>{{ t('targetedUi.deposit.description') }}</p>
        </div>
      </div>

      <div class="dashboard-card balance-card">
        <div class="card-header">
          <h2 class="card-title">{{ t('targetedUi.deposit.balanceTitle') }}</h2>
        </div>
        <div class="card-body">
          <div class="balance-display" v-if="!loading.balance">
            <div class="balance-value">{{ formatAmount(userBalance) }}<span class="currency">đ</span></div>
            <div class="balance-label">{{ t('targetedUi.deposit.balanceDescription') }}</div>
          </div>
          <div class="balance-skeleton" v-else>
            <div class="skeleton-balance-value"></div>
            <div class="skeleton-balance-label"></div>
          </div>
        </div>
      </div>

      <div class="dashboard-card deposit-card">
        <div class="card-header">
          <h2 class="card-title">{{ t('targetedUi.deposit.amountTitle') }}</h2>
        </div>
        <div class="card-body">
          <div class="deposit-notice">
            <IconAlertCircle :size="20" class="notice-icon" />
            <span>{{ t('targetedUi.deposit.minimumNotice', { amount: `${minimumDepositAmount} đ` }) }}</span>
          </div>

          <div class="amount-selection">
            <div class="period-cards">
              <div
                v-for="(amount, index) in presetAmounts"
                :key="index"
                class="period-card"
                :class="{ active: selectedAmount === amount }"
                @click="selectAmount(amount)"
              >
                <div class="period-card-inner">
                  <div class="period-price">
                    <span class="amount">{{ formatDisplayAmount(amount) }}</span>
                    <span class="currency">đ</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="custom-amount">
            <label for="customAmount">{{ t('targetedUi.deposit.customAmount') }}</label>
            <div class="input-container">
              <input
                id="customAmount"
                v-model="customAmount"
                type="number"
                min="1"
                :placeholder="t('targetedUi.deposit.amountPlaceholder')"
                @input="onCustomAmountInput"
              />
              <span class="currency-symbol">đ</span>
            </div>
            <small v-if="amountError" class="error-message">{{ amountError }}</small>
          </div>

          <div class="custom-amount">
            <label for="depositMethod">Phương thức nạp tiền</label>
            <select id="depositMethod" v-model="selectedMethod">
              <option :value="null">Chọn phương thức</option>
              <option v-for="method in methods" :key="method.id" :value="method.id">{{ method.name }}</option>
            </select>
            <small v-if="methodsError" class="error-message">Không tải được phương thức nạp tiền.</small>
          </div>

          <div class="deposit-actions">
            <button
              class="btn-order"
              :disabled="loading.submitting || !isValidAmount || !selectedMethod"
              @click="handleDeposit"
            >
              <IconShoppingCart v-if="!loading.submitting" :size="18" />
              <span v-else class="loader"></span>
              <span>{{ t('targetedUi.deposit.title') }}</span>
            </button>
          </div>
        </div>
      </div>

<div v-if="activeDeposit" class="dashboard-card">
  <div class="card-header">
    <h2 class="card-title">Thông tin chuyển khoản</h2>
  </div>

  <div class="card-body">
    <template v-if="activeDeposit.status === 0 || activeDeposit.status === 1">
      <img
        v-if="activeDeposit.status === 0"
        :src="qrUrl"
        alt="Mã QR nạp tiền"
        style="display:block;width:250px;max-width:100%;margin:0 auto 16px"
      />

      <p>Ngân hàng: <strong>{{ activeDeposit.bank.bank }}</strong></p>
      <p>Chủ tài khoản: <strong>{{ activeDeposit.bank.name }}</strong></p>
      <p>Số tài khoản: <strong>{{ activeDeposit.bank.account }}</strong></p>
      <p>Số tiền: <strong>{{ formatDisplayAmount(activeDeposit.amount) }} đ</strong></p>
      <p>Nội dung chuyển khoản: <strong>{{ activeDeposit.payment_code }}</strong></p>

      <p v-if="activeDeposit.status === 0">
        Chuyển đúng số tiền và nội dung để hệ thống tự động xác nhận.
      </p>
      <p v-else>Đã nhận giao dịch, đang xử lý.</p>

      <button
        v-if="activeDeposit.status === 0"
        type="button"
        @click="checkDeposit(true)"
      >
        Kiểm tra trạng thái
      </button>
    </template>

    <p v-else-if="activeDeposit.status === 3">
      Nạp tiền thành công. Số dư đã được cập nhật.
    </p>

    <p v-else-if="activeDeposit.status === 2">
      Yêu cầu nạp tiền đã bị hủy.
    </p>

    <p v-else-if="activeDeposit.status === 4">
      Yêu cầu nạp tiền đã được xử lý theo trạng thái quy đổi.
    </p>

    <p v-else>Trạng thái nạp tiền không xác định.</p>
  </div>
</div>


      <div class="dashboard-card history-card">
        <div class="card-header">
          <h2 class="card-title">{{ t('targetedUi.deposit.historyTitle') }}</h2>
          <span v-if="!historyLoading && !historyError" class="history-count">{{ t('targetedUi.deposit.historyCount', { count: depositOrders.length }) }}</span>
        </div>
        <div class="card-body">
          <div v-if="historyLoading" class="history-empty">{{ t('targetedUi.deposit.historyLoading') }}</div>
          <div v-else-if="historyError" class="history-empty">{{ t('targetedUi.deposit.historyError') }}</div>
          <div v-else-if="depositOrders.length === 0" class="history-empty">{{ t('targetedUi.deposit.historyEmpty') }}</div>
          <div v-else class="history-list">
            <div
              v-for="order in paginatedHistory"
              :key="order.payment_code"
              class="history-row"
              :class="{ clickable: true }"
              @click="openDepositOrder(order)"
            >
              <div class="history-main">
                <div class="history-amount">{{ formatDisplayAmount(order.amount) }} <span>đ</span></div>
                <div class="history-time">{{ formatHistoryTime(order.created_at) }}</div>
              </div>
              <div class="history-status" :class="getStatusClass(order.status)">
                {{ getStatusText(order.status) }}
              </div>
            </div>
          </div>
          <div v-if="historyTotalPages > 1" class="history-pager">
            <button
              type="button"
              class="pager-btn"
              :disabled="historyPage === 1"
              @click="historyPage--"
            >‹</button>
            <button
              v-for="page in historyTotalPages"
              :key="page"
              type="button"
              class="pager-btn"
              :class="{ active: historyPage === page }"
              @click="historyPage = page"
            >{{ page }}</button>
            <button
              type="button"
              class="pager-btn"
              :disabled="historyPage === historyTotalPages"
              @click="historyPage++"
            >›</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup name="NapTien">
import { ref, computed, onMounted, onBeforeUnmount, reactive } from 'vue';
import { useI18n } from 'vue-i18n';
import { IconAlertCircle, IconShoppingCart } from '@tabler/icons-vue';
import { useToast } from '@/composables/useToast';
import { getUserInfo } from '@/api/user';
import { createSepayDeposit, getDepositMethods, getDeposits, getDeposit } from '@/api/wallet';
import { WALLET_CONFIG } from '@/utils/baseConfig';
import { formatMoney, formatMoneyUnit } from '@/utils/formatters';

const { showToast } = useToast();
const { t } = useI18n();
const methods = ref([]);
const selectedMethod = ref(null);
const methodsError = ref(false);
const activeDeposit = ref(null);
let pollTimer = null;
let checking = false;
const qrUrl = computed(() => {
  const deposit = activeDeposit.value;
  if (!deposit) return '';
  const query = new URLSearchParams({ bank: deposit.bank.bank, acc: deposit.bank.account, amount: String(deposit.amount), des: deposit.payment_code, template: 'compact' });
  return 'https://qr.sepay.vn/img?' + query.toString();
});

const userBalance = ref(0);
const presetAmounts = ref(WALLET_CONFIG.presetAmounts || [10000, 20000, 50000, 100000, 200000, 500000, 1000000, 2000000]);
const selectedAmount = ref(WALLET_CONFIG.defaultSelectedAmount || null);
const customAmount = ref('');
const amountErrorKey = ref('');
const minimumDepositAmount = WALLET_CONFIG.minimumDepositAmount || 1;
const amountError = computed(() => amountErrorKey.value
  ? t(amountErrorKey.value, { amount: `${minimumDepositAmount} đ` })
  : '');

const loading = reactive({
  balance: true,
  submitting: false
});

const depositOrders = ref([]);
const historyLoading = ref(false);
const historyError = ref(false);
const historyPage = ref(1);
const historyPageSize = 5;

const historyTotalPages = computed(() =>
  Math.max(1, Math.ceil(depositOrders.value.length / historyPageSize))
);

const paginatedHistory = computed(() => {
  const start = (historyPage.value - 1) * historyPageSize;
  return depositOrders.value.slice(start, start + historyPageSize);
});

const statusTextMap = {
  0: 'targetedUi.deposit.statusPending',
  1: 'targetedUi.deposit.statusProcessing',
  2: 'targetedUi.deposit.statusCancelled',
  3: 'targetedUi.deposit.statusCompleted',
  4: 'targetedUi.deposit.statusDiscounted'
};

const getStatusText = (status) => t(statusTextMap[status] || 'targetedUi.deposit.statusUnknown');

const getStatusClass = (status) => {
  const map = {
    0: 'status-pending',
    1: 'status-processing',
    2: 'status-cancelled',
    3: 'status-completed',
    4: 'status-discounted'
  };
  return map[status] || '';
};

const formatHistoryTime = (timestamp) => {
  if (!timestamp) return '--';
  const date = new Date(timestamp * 1000);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const openDepositOrder = (order) => {
  if (!order || !order.payment_code) return;

  activeDeposit.value = order;

  if (order.status === 0 || order.status === 1) {
    startPolling();
    checkDeposit();
  } else {
    clearInterval(pollTimer);
  }
};

const fetchDepositHistory = async () => {
  historyLoading.value = true;
  historyError.value = false;
  try {
    const result = await getDeposits();
    depositOrders.value = Array.isArray(result?.data) ? result.data : [];
    historyPage.value = 1;
  } catch (error) {
    depositOrders.value = [];
    historyError.value = true;
  } finally {
    historyLoading.value = false;
  }
};

const formatDisplayAmount = (amount) => formatMoneyUnit(amount);

const formatAmount = (amount) => formatMoney(amount);

const selectAmount = (amount) => {
  selectedAmount.value = amount;
  customAmount.value = '';
  amountErrorKey.value = '';
};

const onCustomAmountInput = () => {
  selectedAmount.value = null;
  if (customAmount.value === '') {
    amountErrorKey.value = '';
    return;
  }
  const amount = Number(customAmount.value);
  if (!Number.isSafeInteger(amount) || amount <= 0 || amount > 21474836) {
    amountErrorKey.value = 'targetedUi.deposit.amountInvalid';
  } else if (amount < minimumDepositAmount) {
    amountErrorKey.value = 'targetedUi.deposit.amountMinimum';
  } else {
    amountErrorKey.value = '';
  }
};

const currentAmount = computed(() => {
  if (selectedAmount.value) return selectedAmount.value;
  if (customAmount.value && Number(customAmount.value) >= minimumDepositAmount) {
    return Number(customAmount.value);
  }
  return null;
});

const isValidAmount = computed(() => Number.isSafeInteger(currentAmount.value) && currentAmount.value >= minimumDepositAmount && currentAmount.value <= 21474836 && !amountErrorKey.value);

const fetchUserBalance = async () => {
  loading.balance = true;
  try {
    const response = await getUserInfo();
    if (response && response.data) {
      userBalance.value = response.data.balance || 0;
    }
  } catch (error) {
    const message = error.response?.message || error.message;
    showToast(message || t('targetedUi.deposit.balanceError'), 'error', { translate: !!message });
  } finally {
    loading.balance = false;
  }
};

const handleDeposit = async () => {
  if (!isValidAmount.value) {
    showToast(t('targetedUi.deposit.amountRequired'), 'warning', { translate: false });
    return;
  }
  try {
    loading.submitting = true;
    const response = await createSepayDeposit(currentAmount.value, selectedMethod.value);
    if (!response?.data?.payment_code) throw new Error('Không tạo được yêu cầu nạp tiền');
    activeDeposit.value = response.data;
    startPolling();
    fetchDepositHistory();
  } catch (error) {
    const message = error.response?.message || error.message;
    showToast(message || t('targetedUi.deposit.failed'), 'error', { translate: !!message });
  } finally {
    loading.submitting = false;
  }
};

const checkDeposit = async (manual = false) => {
  if (checking || !activeDeposit.value?.payment_code) return;
  const code = activeDeposit.value.payment_code;
  checking = true;
  try {
    const response = await getDeposit(code);
    if (activeDeposit.value?.payment_code !== code || !response?.data) return;
    activeDeposit.value = response.data;
    if (response.data.status === 3) {
      clearInterval(pollTimer);
      fetchUserBalance();
      fetchDepositHistory();
    } else if (manual) {
      showToast('Chưa nhận được giao dịch.', 'info', { translate: false });
    }
  } catch {
    if (manual) showToast('Không kiểm tra được trạng thái nạp tiền.', 'error', { translate: false });
  } finally {
    checking = false;
  }
};

const startPolling = () => {
  clearInterval(pollTimer);
  pollTimer = setInterval(() => { if (!document.hidden) checkDeposit(); }, 5000);
};

onMounted(async () => {
  fetchUserBalance();
  fetchDepositHistory();
  try {
    const response = await getDepositMethods();
    methods.value = Array.isArray(response?.data) ? response.data : [];
    if (methods.value.length === 1) selectedMethod.value = methods.value[0].id;
  } catch {
    methodsError.value = true;
  }
});
onBeforeUnmount(() => clearInterval(pollTimer));
</script>

<style lang="scss" scoped>
.deposit-container {
  padding: 20px;
  display: flex;
  justify-content: center;
  padding-bottom: 80px;

  .deposit-inner {
    width: 100%;
    max-width: 1200px;
  }

  .dashboard-card {
    width: 100%;
    box-sizing: border-box;
    background-color: var(--card-bg-color);
    border-radius: 12px;
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);
    padding: 20px;
    margin-bottom: 24px;
    border: 1px solid var(--border-color);
    position: relative;
    overflow: hidden;
    transition: all 0.3s ease;

    &:hover {
      box-shadow: 0 4px 15px rgba(0, 0, 0, 0.08);
      border-color: rgba(var(--theme-color-rgb), 0.3);
    }

    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 15px;
      position: relative;
      z-index: 1;

      .card-title {
        font-size: 18px;
        font-weight: 600;
        margin: 0;
      }
    }

    .card-body {
      position: relative;
      z-index: 1;
    }
  }

  .welcome-card .card-body p {
    color: var(--secondary-text-color);
    font-size: 14px;
    line-height: 1.6;
    margin: 0;
  }

  .balance-card .card-body {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 0;
  }

  .balance-display {
    text-align: center;

    .balance-value {
      font-size: 3.2rem;
      font-weight: 800;
      color: var(--text-color);
      margin-bottom: 12px;
      display: flex;
      align-items: baseline;
      justify-content: center;
      gap: 6px;

      .currency {
        font-size: 1.4rem;
        font-weight: 700;
        color: var(--theme-color);
      }
    }

    .balance-label {
      font-size: 1.1rem;
      color: var(--secondary-text-color);
    }
  }

  .balance-skeleton {
    width: 100%;
    text-align: center;

    .skeleton-balance-value {
      height: 56px;
      width: 220px;
      margin: 0 auto 12px;
      border-radius: 8px;
      background: linear-gradient(90deg, var(--border-color) 25%, rgba(255,255,255,0.08) 50%, var(--border-color) 75%);
      background-size: 200% 100%;
      animation: shimmer 1.4s infinite;
    }

    .skeleton-balance-label {
      height: 16px;
      width: 180px;
      margin: 0 auto;
      border-radius: 6px;
      background: var(--border-color);
    }
  }

  .deposit-notice {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 12px 14px;
    border-radius: 10px;
    background: rgba(var(--theme-color-rgb), 0.08);
    color: var(--secondary-text-color);
    margin-bottom: 18px;
    font-size: 14px;

    .notice-icon {
      color: var(--theme-color);
      flex-shrink: 0;
    }
  }

  .period-cards {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
    gap: 12px;
  }

  .period-card {
    cursor: pointer;
    border-radius: 12px;
    overflow: hidden;
    border: 2px solid var(--border-color);
    transition: all 0.3s ease;

    &.active {
      border-color: var(--theme-color);

      .period-card-inner {
        background-color: rgba(var(--theme-color-rgb), 0.1);
      }

      .currency,
      .amount {
        color: var(--theme-color);
      }
    }

    .period-card-inner {
      padding: 16px 12px;
      display: flex;
      justify-content: center;
      align-items: center;
    }

    .period-price {
      display: flex;
      align-items: baseline;
      justify-content: center;

      .amount {
        font-size: 20px;
        font-weight: 700;
      }

      .currency {
        font-size: 14px;
        font-weight: 600;
        margin-left: 4px;
      }
    }
  }

  .custom-amount {
    margin-top: 18px;

    label {
      display: block;
      font-size: 0.95rem;
      color: var(--secondary-text-color);
      margin-bottom: 10px;
      font-weight: 500;
    }

    select {
      width: 100%;
      height: 50px;
      padding: 0 16px;
      border: 1px solid var(--border-color);
      border-radius: 10px;
      background: var(--card-bg-color);
      color: var(--text-color);
    }

    .input-container {
      position: relative;
      display: flex;
      align-items: center;
      height: 50px;

      .currency-symbol {
        position: absolute;
        right: 15px;
        font-weight: 600;
        font-size: 1.2rem;
      }

      input {
        width: 100%;
        height: 50px;
        border-radius: 10px;
        border: 1px solid var(--border-color);
        background: transparent;
        color: var(--text-color);
        padding: 0 42px 0 16px;
        font-size: 16px;
        outline: none;

        &:focus {
          border-color: var(--theme-color);
        }
      }
    }

    .error-message {
      display: block;
      margin-top: 8px;
      color: #e53935;
    }
  }

  .deposit-actions {
    margin-top: 20px;

    .btn-order {
      width: 100%;
      height: 48px;
      border: none;
      border-radius: 12px;
      background: var(--theme-color);
      color: #fff;
      font-size: 16px;
      font-weight: 600;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      cursor: pointer;

      &:disabled {
        opacity: 0.6;
        cursor: not-allowed;
      }
    }

    .loader {
      width: 16px;
      height: 16px;
      border: 2px solid rgba(255,255,255,0.35);
      border-top-color: #fff;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }
  }

  .history-count {
    padding: 5px 10px;
    border-radius: 20px;
    background: rgba(var(--theme-color-rgb), 0.1);
    color: var(--secondary-text-color);
    font-size: 13px;
    white-space: nowrap;
  }

  .history-empty {
    text-align: center;
    color: var(--secondary-text-color);
    padding: 20px 0;
    font-size: 14px;
  }

  .history-list {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .history-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 12px 14px;
    border-radius: 12px;
    border: 1px solid var(--border-color);
    background: rgba(var(--theme-color-rgb), 0.04);

    &.clickable {
      cursor: pointer;
    }
  }

  .history-main {
    min-width: 0;
  }

  .history-amount {
    font-size: 16px;
    font-weight: 700;

    span {
      font-size: 13px;
      font-weight: 600;
      color: var(--theme-color);
    }
  }

  .history-time {
    margin-top: 4px;
    font-size: 12px;
    color: var(--secondary-text-color);
  }

  .history-status {
    flex-shrink: 0;
    font-size: 12px;
    font-weight: 600;
    padding: 4px 10px;
    border-radius: 999px;

    &.status-pending {
      color: #f59e0b;
      background: rgba(245, 158, 11, 0.12);
    }

    &.status-processing {
      color: var(--theme-color);
      background: rgba(var(--theme-color-rgb), 0.12);
    }

    &.status-cancelled {
      color: #e53935;
      background: rgba(229, 57, 53, 0.12);
    }

    &.status-completed {
      color: #22c55e;
      background: rgba(34, 197, 94, 0.12);
    }

    &.status-discounted {
      color: #64748b;
      background: rgba(100, 116, 139, 0.12);
    }
  }

  .history-pager {
    display: flex;
    justify-content: center;
    gap: 8px;
    margin-top: 16px;
  }

  .pager-btn {
    min-width: 32px;
    height: 32px;
    padding: 0 8px;
    border-radius: 8px;
    border: 1px solid var(--border-color);
    background: transparent;
    color: var(--text-color);
    cursor: pointer;

    &.active {
      border-color: var(--theme-color);
      background: rgba(var(--theme-color-rgb), 0.12);
      color: var(--theme-color);
      font-weight: 700;
    }

    &:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }
  }
}

@keyframes shimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
</style>
