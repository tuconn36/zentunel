<template>
  <Teleport to="body">
    <div v-if="show" class="guide-overlay" @click.self="$emit('close')">
      <section
        ref="dialog"
        class="guide"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="titleId"
        :aria-describedby="descriptionId"
      >
        <div class="guide__bar" aria-hidden="true"><span :style="{ width: `${(step / 7) * 100}%` }"></span></div>

        <header class="guide__header">
          <div class="guide__header-leading">
            <button v-if="step > 1" type="button" class="guide__icon-button" :aria-label="$t('common.back')" @click="changeStep(step - 1)">
              <IconArrowLeft :size="19" />
            </button>
            <div class="guide__brand" aria-hidden="true">
              <span class="guide__signal"><i v-for="bar in 3" :key="bar" :class="{ 'is-on': bar <= activeMilestone + 1 }"></i></span>
              <span class="guide__brand-copy">
                <strong>{{ $t('dashboard.guide.journeyTitle') }}</strong>
                <span>{{ $t('dashboard.guide.stepLabel', { current: step, total: 7 }) }}</span>
              </span>
            </div>
          </div>
          <button ref="closeButton" type="button" class="guide__icon-button" :aria-label="$t('common.close')" @click="$emit('close')"><IconX :size="20" /></button>
        </header>

        <ol class="guide__stepper" aria-hidden="true">
          <li
            v-for="(milestone, index) in milestones"
            :key="milestone.key"
            :class="{ 'is-active': activeMilestone === index && step < 7, 'is-done': activeMilestone > index || step === 7 }"
          >
            <span class="guide__stepper-icon">
              <IconCheck v-if="activeMilestone > index || step === 7" :size="16" stroke-width="2.4" />
              <component :is="milestone.icon" v-else :size="17" stroke-width="1.8" />
            </span>
            <span class="guide__stepper-label">{{ $t(`dashboard.guide.${milestone.key}`) }}</span>
          </li>
        </ol>

        <div ref="scrollArea" class="guide__scroll">
          <Transition :name="stepDirection" mode="out-in" @after-enter="focusStep" @enter-cancelled="focusStep">
            <div :key="step" class="guide__content" :class="{ 'guide__content--hero': step === 1 || step === 2 || step === 7 }" :inert="transitioning">
              <template v-if="step === 1 || step === 2">
                <div class="guide__hero-symbol" :class="{ 'guide__hero-symbol--cart': step === 2 }" aria-hidden="true">
                  <IconShieldLock v-if="step === 1" :size="36" stroke-width="1.5" />
                  <IconShoppingCart v-else :size="36" stroke-width="1.5" />
                </div>
                <span class="guide__eyebrow guide__eyebrow--accent">{{ $t('dashboard.guide.introBadge') }}</span>
                <h2 :id="titleId" ref="stepTitle" class="guide__title" tabindex="-1">{{ $t(step === 1 ? 'dashboard.guideModalTitle' : 'dashboard.guidePurchaseTitle') }}</h2>
                <p :id="descriptionId" class="guide__description">{{ $t(step === 1 ? 'dashboard.guideModalDescription' : 'dashboard.guidePurchaseDescription') }}</p>
                <div class="guide__hero-actions">
                  <button v-if="step === 1" type="button" class="guide__button guide__button--primary" @click="changeStep(2)">
                    {{ $t('dashboard.guideModalStart') }} <IconArrowRight :size="18" />
                  </button>
                  <template v-else>
                    <button type="button" class="guide__button guide__button--primary" @click="changeStep(3)"><IconCheck :size="18" /> {{ $t('dashboard.guidePurchased') }}</button>
                    <button type="button" class="guide__button guide__button--secondary" @click="$emit('shop')"><IconShoppingCart :size="18" /> {{ $t('dashboard.guideNotPurchased') }}</button>
                  </template>
                </div>
              </template>

              <template v-else-if="step === 3">
                <span class="guide__section-number">1/3</span>
                <h2 :id="titleId" ref="stepTitle" class="guide__title" tabindex="-1">{{ $t('dashboard.guide.carrierTitle') }}</h2>
                <p :id="descriptionId" class="guide__description">{{ $t('dashboard.guide.carrierDescription') }}</p>
                <div class="guide__carriers" role="group" :aria-label="$t('dashboard.guide.carrierTitle')" :style="carrierStyle">
                  <button v-for="item in carriers" :key="item.id" type="button" class="guide__carrier" :class="{ 'is-selected': carrier === item.id }" :aria-pressed="carrier === item.id" @click="selectCarrier(item.id)">{{ item.name }}</button>
                </div>
                <div class="guide__notice"><IconAlertTriangle :size="19" /><span>{{ $t('dashboard.guide.carrierWarning') }}</span></div>
                <div class="guide__plans" :style="carrierStyle">
                  <article v-for="plan in carrierPlans" :key="plan.name" class="guide__plan" :class="{ 'is-popular': plan.popular }">
                    <span v-if="plan.popular" class="guide__plan-badge"><IconStar :size="12" stroke-width="2.2" /> {{ $t('dashboard.guide.popular') }}</span>
                    <div class="guide__plan-head">
                      <span class="guide__plan-icon" aria-hidden="true"><IconDeviceMobile :size="20" /></span>
                      <strong>{{ plan.name }}</strong>
                      <span class="guide__plan-price">{{ $t(plan.weekly ? 'dashboard.guide.priceWeek' : 'dashboard.guide.priceMonth', { price: plan.price }) }}</span>
                    </div>
                    <p>{{ $t(`dashboard.guide.${plan.description}`) }}</p>
                    <ul><li v-for="feature in plan.features" :key="feature">{{ $t(`dashboard.guide.${feature}`) }}</li></ul>
                    <a v-if="plan.message" class="guide__plan-link" :href="smsHref(plan)"><IconMessage :size="15" /> {{ $t('dashboard.guide.sms', { message: plan.message, number: plan.number }) }}</a>
                    <span v-else class="guide__plan-link"><IconInfoCircle :size="15" /> {{ $t('dashboard.guide.checkCarrier') }}</span>
                  </article>
                </div>
                <p class="guide__disclaimer">{{ $t('dashboard.guide.carrierDisclaimer') }}</p>
              </template>

              <template v-else-if="step === 4">
                <span class="guide__section-number">2/3</span>
                <h2 :id="titleId" ref="stepTitle" class="guide__title" tabindex="-1">{{ $t('dashboard.guide.deviceTitle') }}</h2>
                <p :id="descriptionId" class="guide__description">{{ $t('dashboard.guide.deviceDescription') }}</p>
                <div class="guide__devices">
                  <button v-for="item in devices" :key="item.id" type="button" class="guide__device" :class="{ 'is-current': knownDevice === item.id }" @click="chooseDevice(item.id)">
                    <span class="guide__device-icon" :class="`guide__device-icon--${item.id}`"><component :is="item.icon" :size="30" stroke-width="1.6" /></span>
                    <strong>{{ item.name }}</strong><span>{{ $t(`dashboard.guide.${item.description}`) }}</span><IconArrowRight class="guide__device-arrow" :size="17" />
                  </button>
                </div>
                <button type="button" class="guide__button guide__button--text guide__docs-link" @click="$emit('start')"><IconFileText :size="18" /> {{ $t('dashboard.guide.finishDocs') }}</button>
              </template>

              <template v-else-if="step === 5">
                <span class="guide__section-number">3/3</span>
                <h2 :id="titleId" ref="stepTitle" class="guide__title" tabindex="-1">{{ $t('dashboard.guide.appTitle', { device: selectedDevice.name }) }}</h2>
                <p :id="descriptionId" class="guide__description">{{ $t('dashboard.guide.appDescription') }}</p>
                <div v-if="availableApps.length" class="guide__apps">
                  <button v-for="app in availableApps" :key="app.id" type="button" class="guide__app" @click="chooseApp(app)">
                    <span class="guide__app-icon" :class="`guide__app-icon--${app.id}`">{{ app.initial }}</span>
                    <span class="guide__app-copy"><strong>{{ app.name }}</strong><span>{{ $t(`dashboard.guide.${app.description}`) }}</span><small v-if="app.oneTap"><IconCheck :size="14" /> {{ $t('dashboard.guide.appOneTap') }}</small></span>
                    <IconArrowRight class="guide__app-arrow" :size="19" />
                  </button>
                </div>
                <template v-else>
                  <p class="guide__disclaimer">{{ $t('dashboard.guide.noApps') }}</p>
                  <button type="button" class="guide__button guide__button--secondary guide__docs-link" @click="$emit('start')"><IconFileText :size="18" /> {{ $t('dashboard.guide.finishDocs') }}</button>
                </template>
              </template>

              <template v-else-if="step === 6">
                <span class="guide__section-number">{{ selectedDevice.name }}</span>
                <h2 :id="titleId" ref="stepTitle" class="guide__title" tabindex="-1">{{ $t('dashboard.guide.installTitle', { app: selectedApp.name }) }}</h2>
                <p :id="descriptionId" class="guide__description">{{ $t(`dashboard.guide.${selectedApp.description}`) }}</p>
                <div class="guide__install">
                  <div class="guide__install-main">
                    <div class="guide__selected-app"><span class="guide__app-icon" :class="`guide__app-icon--${selectedApp.id}`">{{ selectedApp.initial }}</span><div><strong>{{ selectedApp.name }}</strong><span>{{ selectedDevice.name }}</span></div></div>
                    <div class="guide__install-actions">
                      <button v-if="selectedApp.oneTap" type="button" class="guide__action is-primary" @click="importApp">
                        <span class="guide__action-icon"><IconLink :size="18" /></span>
                        <span class="guide__action-label">{{ $t('dashboard.guide.installImport', { app: selectedApp.name }) }}</span>
                        <IconArrowRight class="guide__action-arrow" :size="17" />
                      </button>
                      <button type="button" class="guide__action" :class="{ 'is-primary': !selectedApp.oneTap, 'is-success': copied }" @click="copySubscription">
                        <span class="guide__action-icon"><IconCheck v-if="copied" :size="18" stroke-width="2.4" /><IconCopy v-else :size="18" /></span>
                        <span class="guide__action-label">{{ $t('dashboard.guide.installCopy') }}</span>
                      </button>
                      <a v-if="selectedApp.url" class="guide__action" :href="selectedApp.url" target="_blank" rel="noopener noreferrer">
                        <span class="guide__action-icon"><IconDownload :size="18" /></span>
                        <span class="guide__action-label">{{ $t('dashboard.guide.installDownload', { app: selectedApp.name }) }}</span>
                        <IconArrowRight class="guide__action-arrow" :size="17" />
                      </a>
                      <button v-else type="button" class="guide__action" @click="downloadApp">
                        <span class="guide__action-icon"><IconDownload :size="18" /></span>
                        <span class="guide__action-label">{{ $t('dashboard.guide.installDownload', { app: selectedApp.name }) }}</span>
                      </button>
                    </div>
                    <p v-if="actionMessage" class="guide__action-message" role="status" aria-live="polite">{{ $t(`dashboard.guide.${actionMessage}`) }}</p>
                  </div>
                  <ol class="guide__instructions">
                    <li v-for="number in 3" :key="number"><span class="guide__instruction-number">{{ number }}</span><div><strong>{{ $t(`dashboard.guide.installStep${number}`) }}</strong><p>{{ $t(`dashboard.guide.installStep${number}Description`, { app: selectedApp.name }) }}</p></div></li>
                  </ol>
                </div>
              </template>

              <template v-else>
                <div class="guide__hero-symbol guide__hero-symbol--success" aria-hidden="true"><IconCheck :size="38" stroke-width="1.8" /></div>
                <h2 :id="titleId" ref="stepTitle" class="guide__title" tabindex="-1">{{ $t('dashboard.guide.finishTitle') }}</h2>
                <p :id="descriptionId" class="guide__description">{{ $t('dashboard.guide.finishDescription') }}</p>
                <div class="guide__hero-actions">
                  <button type="button" class="guide__button guide__button--primary" @click="$emit('close')"><IconCheck :size="18" /> {{ $t('dashboard.guide.finishClose') }}</button>
                  <button type="button" class="guide__button guide__button--secondary" @click="$emit('start')"><IconFileText :size="18" /> {{ $t('dashboard.guide.finishDocs') }}</button>
                  <button type="button" class="guide__button guide__button--text" @click="changeStep(1)"><IconRefresh :size="18" /> {{ $t('dashboard.guide.finishRestart') }}</button>
                </div>
              </template>
            </div>
          </Transition>
        </div>

        <footer v-if="step === 3 || step === 6" class="guide__footer">
          <button v-if="step === 3" type="button" class="guide__button guide__button--primary guide__button--wide" @click="continueFromCarrier">{{ $t('dashboard.guide.carrierContinue') }} <IconArrowRight :size="18" /></button>
          <button v-else type="button" class="guide__button guide__button--primary guide__button--wide" @click="changeStep(7)"><IconCheck :size="18" /> {{ $t('dashboard.guide.installDone') }}</button>
        </footer>
      </section>
    </div>
  </Teleport>
</template>

<script>
import { computed, nextTick, onBeforeUnmount, ref, useId, watch } from 'vue';
import {
  IconAlertTriangle, IconArrowLeft, IconArrowRight, IconCheck, IconCopy, IconDeviceMobile, IconDownload, IconFileText, IconBrandAndroid, IconBrandApple, IconBrandWindows,
  IconInfoCircle, IconLink, IconMessage, IconRefresh, IconShieldLock, IconShoppingCart, IconStar, IconX
} from '@tabler/icons-vue';
// `color` là màu thương hiệu nhà mạng, dùng làm điểm nhấn cho phần chọn gói.
const carriers = [
  { id: 'vinaphone', name: 'Vinaphone', color: '#1a82e2' },
  { id: 'viettel', name: 'Viettel', color: '#e5322d' },
  { id: 'mobifone', name: 'Mobifone', color: '#0f9fd8' }
];

// Package details come from the supplied reference images and may change.
const plans = {
  viettel: [
    { name: 'T15KN', price: '15.000', weekly: true, popular: true, description: 'weeklyDescription', features: ['weeklyFeature1', 'weeklyFeature2'], message: 'T15KN', number: '191' },
    { name: 'TikTok 50K', price: '50.000', description: 'tiktokDescription', features: ['tiktokFeature1', 'tiktokFeature2'], message: 'T50K', number: '191' },
    { name: 'MXH100', price: '100.000', description: 'mxhDescription', features: ['mxhFeature'] }
  ],
  vinaphone: [
    { name: '0 NỀN', price: '0', description: 'zeroDescription', features: ['zeroFeature'] },
    { name: 'TK30', price: '30.000', popular: true, description: 'tkDescription', features: ['tkFeature1', 'tkFeature2'], message: 'TK30', number: '888' }
  ],
  mobifone: [
    { name: 'DK TIK30', price: '50.000', description: 'mobifoneDescription', features: ['mobifoneFeature1', 'mobifoneFeature2'], message: 'DK TIK30', number: '9199' }
  ]
};

const devices = [
  { id: 'android', name: 'Android', description: 'androidDescription', icon: IconBrandAndroid },
  { id: 'ios', name: 'iOS', description: 'iosDescription', icon: IconBrandApple },
  { id: 'windows', name: 'Windows', description: 'windowsDescription', icon: IconBrandWindows }
];

// `url`: link tải app theo nền tảng (hãy kiểm tra lại trước khi phát hành).
// `oneTap`: app hỗ trợ nhập link đăng ký bằng một chạm (khớp logic trong importApp).
const apps = {
  android: [
    { id: 'v2rayng', name: 'V2rayNG', initial: 'V', description: 'appV2rayDescription', oneTap: true, url: 'https://play.google.com/store/apps/details?id=com.v2ray.ang' },
    { id: 'happ', name: 'Happ', initial: 'H', description: 'appHappDescription', url: 'https://play.google.com/store/apps/details?id=com.happproxy' }
  ],
  ios: [
    { id: 'shadowrocket', name: 'Shadowrocket', initial: 'S', description: 'appShadowrocketDescription', oneTap: true, url: 'https://apps.apple.com/app/shadowrocket/id932747118' },
    { id: 'happ', name: 'Happ', initial: 'H', description: 'appHappDescription', url: 'https://apps.apple.com/app/happ-proxy-utility/id6504287215' }
  ],
  windows: [
    { id: 'v2rayn', name: 'v2rayN', initial: 'N', description: 'appV2rayNDescription', url: 'https://github.com/2dust/v2rayN/releases/latest' }
  ]
};

// Nhớ nhà mạng / thiết bị đã chọn cho lần mở sau.
const STORAGE_KEY = 'instruct-modal:prefs';
const readPrefs = () => {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; } catch (error) { return {}; }
};
const writePrefs = (patch) => {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...readPrefs(), ...patch })); } catch (error) { /* bỏ qua */ }
};
const detectDevice = () => {
  if (typeof navigator === 'undefined') return null;
  const ua = navigator.userAgent || '';
  if (/android/i.test(ua)) return 'android';
  if (/iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios';
  if (/windows/i.test(ua)) return 'windows';
  return null;
};

export default {
  name: 'InstructModal',
  components: {
    IconAlertTriangle, IconArrowLeft, IconArrowRight, IconCheck, IconCopy, IconDeviceMobile,
    IconDownload, IconFileText, IconInfoCircle, IconLink, IconMessage, IconRefresh,
    IconShieldLock, IconShoppingCart, IconStar, IconX
  },
  props: {
    show: { type: Boolean, default: false },
    subscribeUrl: { type: String, default: '' }
  },
  emits: ['close', 'start', 'shop', 'import'],
  setup(props, { emit }) {
    const dialog = ref(null);
    const scrollArea = ref(null);
    const closeButton = ref(null);
    const stepTitle = ref(null);
    const step = ref(1);
    const stepDirection = ref('guide-forward');
    const transitioning = ref(false);
    const carrier = ref('vinaphone');
    const device = ref('android');
    const selectedApp = ref(apps.android[0]);
    const actionMessage = ref('');
    const knownDevice = ref(null);
    const copied = ref(false);
    const titleId = useId();
    const descriptionId = useId();
    const milestones = [
      { key: 'journeyPlan', icon: IconShoppingCart },
      { key: 'journeyDevice', icon: IconDeviceMobile },
      { key: 'journeyConnect', icon: IconShieldLock }
    ];
    const activeMilestone = computed(() => step.value < 4 ? 0 : step.value < 6 ? 1 : 2);
    // Gói phổ biến lên đầu; các gói còn lại giữ nguyên thứ tự trong file cấu hình.
    const carrierPlans = computed(() => [...plans[carrier.value]].sort((x, y) => Number(!!y.popular) - Number(!!x.popular)));
    const carrierIndex = computed(() => carriers.findIndex((item) => item.id === carrier.value));
    const carrierStyle = computed(() => ({
      '--carrier': carriers[carrierIndex.value]?.color,
      '--carrier-index': carrierIndex.value
    }));
    const selectedDevice = computed(() => devices.find((item) => item.id === device.value));
    const availableApps = computed(() => apps[device.value]);
    let previousFocus = null;
    let copiedTimer = null;
    let bodyOverflow = null;
    const lockScroll = () => {
      if (bodyOverflow !== null) return;
      bodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    };
    const unlockScroll = () => {
      if (bodyOverflow === null) return;
      document.body.style.overflow = bodyOverflow;
      bodyOverflow = null;
    };

    const changeStep = (nextStep) => {
      if (transitioning.value || nextStep === step.value) return;
      closeButton.value?.focus();
      scrollArea.value?.querySelector('.guide__content')?.setAttribute('inert', '');
      transitioning.value = true;
      stepDirection.value = nextStep > step.value ? 'guide-forward' : 'guide-backward';
      step.value = nextStep;
      actionMessage.value = '';
      copied.value = false;
      if (scrollArea.value) scrollArea.value.scrollTop = 0;
    };
    const selectCarrier = (id) => {
      carrier.value = id;
      writePrefs({ carrier: id });
    };
    const continueFromCarrier = () => changeStep(knownDevice.value ? 5 : 4);
    const chooseDevice = (id) => {
      device.value = id;
      knownDevice.value = id;
      writePrefs({ device: id });
      selectedApp.value = apps[id][0] || apps.android[0];
      changeStep(5);
    };
    const chooseApp = (app) => {
      selectedApp.value = app;
      changeStep(6);
    };
    const focusStep = async () => {
      transitioning.value = false;
      await nextTick();
      if (!props.show) return;
      if (scrollArea.value) scrollArea.value.scrollTop = 0;
      if (document.activeElement === closeButton.value || !dialog.value?.contains(document.activeElement)) {
        stepTitle.value?.focus();
      }
    };
    const smsHref = (plan) => {
      const separator = /iPad|iPhone|iPod/.test(navigator.userAgent) ? '&' : '?';
      return `sms:${plan.number}${separator}body=${encodeURIComponent(plan.message)}`;
    };

    const downloadApp = () => {
      actionMessage.value = 'downloadUnavailable';
    };
    const importApp = () => {
      if (!props.subscribeUrl) {
        actionMessage.value = 'linkUnavailable';
      } else if (selectedApp.value.id === 'shadowrocket' || (selectedApp.value.id === 'v2rayng' && device.value === 'android')) {
        actionMessage.value = '';
        emit('import', selectedApp.value.id);
      } else {
        actionMessage.value = 'importUnavailable';
      }
    };
    const copySubscription = async () => {
      if (!props.subscribeUrl) {
        actionMessage.value = 'linkUnavailable';
        return;
      }
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(props.subscribeUrl);
        } else {
          const textarea = document.createElement('textarea');
          const focused = document.activeElement;
          textarea.value = props.subscribeUrl;
          textarea.style.position = 'fixed';
          textarea.style.opacity = '0';
          dialog.value.appendChild(textarea);
          try {
            textarea.focus();
            textarea.select();
            if (!document.execCommand('copy')) throw new Error('Copy failed');
          } finally {
            textarea.remove();
            focused?.focus();
          }
        }
        actionMessage.value = 'copySuccess';
        copied.value = true;
        clearTimeout(copiedTimer);
        copiedTimer = setTimeout(() => { copied.value = false; }, 2200);
      } catch (error) {
        actionMessage.value = 'copyError';
      }
    };

    const restoreFocus = () => {
      if (previousFocus && previousFocus.isConnected) previousFocus.focus();
      previousFocus = null;
    };
    const handleKeydown = (event) => {
      if (!props.show) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        emit('close');
        return;
      }
      if (event.key !== 'Tab' || !dialog.value) return;
      const controls = Array.from(dialog.value.querySelectorAll('button:not(:disabled), a[href]'))
        .filter((control) => !control.closest('[inert]'));
      if (!controls.length) return;
      const first = controls[0];
      const last = controls[controls.length - 1];
      const focused = document.activeElement;
      if (!dialog.value.contains(focused)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      } else if (event.shiftKey && focused === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && focused === last) {
        event.preventDefault();
        first.focus();
      }
      event.stopPropagation();
    };
    watch(() => props.show, (show) => {
      if (show) {
        step.value = 1;
        stepDirection.value = 'guide-forward';
        transitioning.value = false;
        const prefs = readPrefs();
        carrier.value = carriers.some((item) => item.id === prefs.carrier) ? prefs.carrier : 'vinaphone';
        const remembered = devices.some((item) => item.id === prefs.device) ? prefs.device : null;
        knownDevice.value = remembered || detectDevice();
        device.value = knownDevice.value || 'android';
        selectedApp.value = apps[device.value][0] || apps.android[0];
        actionMessage.value = '';
        previousFocus = document.activeElement;
        document.addEventListener('keydown', handleKeydown);
        lockScroll();
        nextTick(() => { if (props.show) closeButton.value?.focus(); });
      } else {
        document.removeEventListener('keydown', handleKeydown);
        unlockScroll();
        restoreFocus();
      }
    }, { immediate: true, flush: 'post' });
    onBeforeUnmount(() => {
      clearTimeout(copiedTimer);
      document.removeEventListener('keydown', handleKeydown);
      unlockScroll();
      restoreFocus();
    });

    return {
      dialog, scrollArea, closeButton, stepTitle, step, stepDirection, transitioning, titleId, descriptionId,
      milestones, activeMilestone, carriers, carrier, carrierPlans, carrierStyle, devices, selectedDevice,
      availableApps, selectedApp, actionMessage, knownDevice, copied, changeStep, selectCarrier, continueFromCarrier, chooseDevice, chooseApp, focusStep, smsHref,
      downloadApp, importApp, copySubscription
    };
  }
};
</script>

<style scoped>
.guide-overlay {
  position: fixed;
  inset: 0;
  z-index: 100000;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  padding: 22px;
  background: rgba(5, 10, 22, 0.66);
  -webkit-backdrop-filter: blur(8px);
  backdrop-filter: blur(8px);
}

.guide {
  --g-accent: var(--theme-color, #4f86f7);
  --g-accent-rgb: var(--theme-color-rgb, 79, 134, 247);
  --g-border: var(--border-color, rgba(255, 255, 255, 0.1));
  --g-muted: var(--secondary-text-color, #a7afbd);
  --g-surface: rgba(var(--g-accent-rgb), 0.04);
  --g-card: var(--card-background, #1e1e1e);
  position: relative;
  display: flex;
  flex-direction: column;
  width: min(720px, 100%);
  max-height: min(780px, 100%);
  min-height: min(540px, 100%);
  overflow: hidden;
  border: 1px solid var(--g-border);
  border-radius: 22px;
  background: var(--g-card);
  color: var(--text-color, #fff);
  box-shadow: 0 30px 90px rgba(0, 0, 0, 0.38);
  animation: guide-in 0.28s cubic-bezier(0.2, 0.8, 0.2, 1);
}

/* ---------- Thanh tiến trình mảnh trên cùng ---------- */
.guide__bar { position: absolute; inset: 0 0 auto; z-index: 2; height: 3px; background: rgba(var(--g-accent-rgb), 0.12); }
.guide__bar span { display: block; height: 100%; background: var(--g-accent); border-radius: 0 3px 3px 0; transition: width 0.4s cubic-bezier(0.3, 0.7, 0.2, 1); }

/* ---------- Header: vạch sóng + tên hành trình ---------- */
.guide__header { display: flex; align-items: center; justify-content: space-between; gap: 14px; padding: 18px 20px 0 24px; }
.guide__header-leading { display: flex; align-items: center; gap: 12px; min-width: 0; }
.guide__icon-button {
  display: inline-flex; align-items: center; justify-content: center; flex: none;
  width: 40px; height: 40px; padding: 0;
  border: 1px solid var(--g-border); border-radius: 12px;
  color: var(--g-muted); background: transparent; cursor: pointer;
  transition: color 0.2s, background 0.2s, border-color 0.2s;
}
.guide__icon-button:hover { color: var(--text-color, #fff); background: rgba(var(--g-accent-rgb), 0.1); border-color: rgba(var(--g-accent-rgb), 0.35); }
.guide__brand { display: flex; align-items: center; gap: 12px; min-width: 0; }
.guide__signal { display: inline-flex; align-items: flex-end; gap: 3px; flex: none; height: 24px; }
.guide__signal i { display: block; width: 6px; border-radius: 2px; background: rgba(var(--g-accent-rgb), 0.2); transition: background 0.35s; }
.guide__signal i:nth-child(1) { height: 9px; }
.guide__signal i:nth-child(2) { height: 16px; }
.guide__signal i:nth-child(3) { height: 24px; }
.guide__signal i.is-on { background: var(--g-accent); }
.guide__brand-copy { display: grid; gap: 1px; min-width: 0; line-height: 1.3; }
.guide__brand-copy strong { font-size: 14px; }
.guide__brand-copy span { color: var(--g-muted); font-size: 12px; }

/* ---------- Stepper ngang ---------- */
.guide__stepper { display: flex; align-items: center; margin: 0; padding: 16px 24px 16px; list-style: none; border-bottom: 1px solid var(--g-border); }
.guide__stepper li { display: flex; align-items: center; gap: 10px; flex: none; color: var(--g-muted); font-size: 13px; font-weight: 600; transition: color 0.25s; }
.guide__stepper li:not(:last-child) { flex: 1; }
.guide__stepper li:not(:last-child)::after { content: ''; flex: 1; height: 2px; min-width: 14px; margin-inline: 12px; border-radius: 2px; background: rgba(var(--g-accent-rgb), 0.18); transition: background 0.35s; }
.guide__stepper li.is-done::after { background: var(--g-accent); }
.guide__stepper li.is-active, .guide__stepper li.is-done { color: var(--text-color, #fff); }
.guide__stepper-icon {
  display: inline-flex; align-items: center; justify-content: center; flex: none;
  width: 32px; height: 32px; border-radius: 50%;
  color: var(--g-muted); background: var(--g-card);
  box-shadow: inset 0 0 0 1.5px rgba(var(--g-accent-rgb), 0.26);
  transition: background 0.25s, color 0.25s, box-shadow 0.25s;
}
.guide__stepper li.is-active .guide__stepper-icon { color: var(--g-accent); box-shadow: inset 0 0 0 2px var(--g-accent), 0 0 0 4px rgba(var(--g-accent-rgb), 0.14); }
.guide__stepper li.is-done .guide__stepper-icon { color: #fff; background: var(--g-accent); box-shadow: none; }
.guide__stepper-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

/* ---------- Nội dung ---------- */
.guide__scroll { min-height: 0; flex: 1; overflow-y: auto; overscroll-behavior: contain; scrollbar-width: thin; }
.guide__content { box-sizing: border-box; padding: 28px 32px 30px; }
.guide__content--hero { display: flex; flex-direction: column; align-items: center; padding-block: 38px 40px; text-align: center; }
.guide__eyebrow, .guide__section-number { color: var(--g-muted); font-size: 12.5px; font-weight: 600; letter-spacing: 0.02em; }
.guide__eyebrow--accent, .guide__section-number { color: var(--g-accent); }
.guide__title { margin: 6px 0 0; font-size: clamp(22px, 3.2vw, 30px); line-height: 1.25; letter-spacing: -0.02em; text-wrap: balance; }
.guide__title { overflow-wrap: anywhere; }
.guide__title:focus { outline: none; }
.guide__description { max-width: 54ch; margin: 10px 0 22px; color: var(--g-muted); font-size: 14px; line-height: 1.7; }
.guide__content--hero .guide__description { max-width: 46ch; margin-bottom: 0; }

.guide__hero-symbol {
  display: inline-flex; align-items: center; justify-content: center;
  width: 84px; height: 84px; margin-bottom: 36px; border-radius: 50%;
  color: var(--g-accent); background: rgba(var(--g-accent-rgb), 0.14);
  box-shadow: 0 0 0 11px rgba(var(--g-accent-rgb), 0.07), 0 0 0 24px rgba(var(--g-accent-rgb), 0.035);
  animation: guide-pop 0.5s cubic-bezier(0.2, 0.8, 0.2, 1) both;
}
.guide__hero-symbol--success { color: #20b978; background: rgba(32, 185, 120, 0.14); box-shadow: 0 0 0 11px rgba(32, 185, 120, 0.08), 0 0 0 24px rgba(32, 185, 120, 0.04); animation: guide-pop 0.5s cubic-bezier(0.2, 0.8, 0.2, 1) both, guide-pulse 1.1s ease-out 0.5s 1; }

/* ---------- Buttons ---------- */
.guide__hero-actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; margin-top: 30px; }
.guide__button {
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  min-height: 46px; padding: 11px 20px;
  border: 1px solid transparent; border-radius: 12px;
  font: inherit; font-size: 13.5px; font-weight: 700; line-height: 1.4; cursor: pointer;
  transition: transform 0.15s, background 0.2s, border-color 0.2s, box-shadow 0.2s, filter 0.2s;
}
a.guide__button { text-decoration: none; }
.guide__button:active { transform: scale(0.98); }
.guide__button--primary { color: #fff; background: var(--g-accent); box-shadow: 0 6px 18px rgba(var(--g-accent-rgb), 0.28); }
.guide__button--primary:hover { filter: brightness(1.07); box-shadow: 0 8px 24px rgba(var(--g-accent-rgb), 0.4); }
.guide__button--secondary { color: var(--text-color, #fff); background: var(--g-surface); border-color: var(--g-border); }
.guide__button--secondary:hover { border-color: rgba(var(--g-accent-rgb), 0.5); background: rgba(var(--g-accent-rgb), 0.09); }
.guide__button--text { color: var(--g-muted); background: transparent; }
.guide__button--text:hover { color: var(--text-color, #fff); }
.guide__docs-link { margin-top: 16px; margin-inline-start: -10px; }
.guide__button--wide { width: 100%; }

/* ---------- Footer cố định ---------- */
.guide__footer { flex: none; padding: 14px 24px calc(16px + env(safe-area-inset-bottom, 0px)); border-top: 1px solid var(--g-border); background: var(--g-card); }

/* ---------- Chọn nhà mạng ---------- */
.guide__carriers {
  --carrier: var(--g-accent);
  position: relative;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  padding: 4px;
  border: 1px solid var(--g-border);
  border-radius: 14px;
  background: rgba(var(--g-accent-rgb), 0.06);
}
.guide__carriers::before {
  content: '';
  position: absolute;
  top: 4px; bottom: 4px; inset-inline-start: 4px;
  width: calc((100% - 8px) / 3);
  border-radius: 10px;
  background: var(--g-card);
  box-shadow: inset 0 0 0 1.5px var(--carrier), 0 4px 12px rgba(0, 0, 0, 0.14);
  transform: translateX(calc(var(--carrier-index, 0) * 100%));
  transition: transform 0.3s cubic-bezier(0.3, 0.8, 0.2, 1), box-shadow 0.3s;
}
[dir='rtl'] .guide__carriers::before { transform: translateX(calc(var(--carrier-index, 0) * -100%)); }
.guide__carrier { position: relative; min-width: 0; padding: 11px 6px; border: 0; border-radius: 10px; background: transparent; color: var(--g-muted); font: inherit; font-size: 13px; font-weight: 700; cursor: pointer; transition: color 0.2s; }
.guide__carrier:hover, .guide__carrier.is-selected { color: var(--text-color, #fff); }

.guide__notice { display: flex; align-items: flex-start; gap: 10px; margin: 14px 0; padding: 12px 14px; border: 1px solid rgba(232, 150, 31, 0.3); border-radius: 12px; background: rgba(232, 150, 31, 0.08); font-size: 12.5px; line-height: 1.55; }
.guide__notice svg { flex: none; margin-top: 1px; color: #e8961f; }

.guide__plans { --carrier: var(--g-accent); display: grid; grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr)); gap: 12px; }
.guide__plan { position: relative; display: flex; flex-direction: column; padding: 16px 16px 14px; overflow: hidden; border: 1px solid var(--g-border); border-radius: 16px; background: var(--g-surface); transition: transform 0.2s, border-color 0.25s, box-shadow 0.25s; }
.guide__plan::before { content: ''; position: absolute; inset: 0 0 auto; height: 3px; background: var(--carrier); transition: background 0.3s; }
.guide__plan:hover { transform: translateY(-2px); border-color: color-mix(in srgb, var(--carrier) 45%, transparent); box-shadow: 0 12px 28px rgba(0, 0, 0, 0.12); }
.guide__plan.is-popular { border-color: color-mix(in srgb, var(--carrier) 55%, transparent); box-shadow: 0 10px 26px color-mix(in srgb, var(--carrier) 10%, transparent); }
.guide__plan-badge { display: inline-flex; align-items: center; align-self: flex-start; gap: 4px; margin-bottom: 10px; padding: 3px 10px 3px 8px; border-radius: 999px; color: var(--carrier); background: color-mix(in srgb, var(--carrier) 16%, transparent); font-size: 11.5px; font-weight: 700; }
.guide__plan-head { display: flex; align-items: center; gap: 10px; }
.guide__plan-head strong { flex: 1; min-width: 0; font-size: 16px; letter-spacing: -0.01em; }
.guide__plan-icon { display: inline-flex; align-items: center; justify-content: center; flex: none; width: 34px; height: 34px; border-radius: 10px; color: var(--carrier); background: color-mix(in srgb, var(--carrier) 14%, transparent); transition: color 0.3s, background 0.3s; }
.guide__plan-price { flex: none; padding: 3px 9px; border-radius: 999px; color: var(--carrier); background: color-mix(in srgb, var(--carrier) 12%, transparent); font-size: 12px; font-weight: 700; font-variant-numeric: tabular-nums; }
.guide__plan p { margin: 10px 0 0; color: var(--g-muted); font-size: 12.5px; line-height: 1.55; }
.guide__plan ul { flex: 1; display: grid; gap: 7px; margin: 12px 0 14px; padding: 0; list-style: none; font-size: 12.5px; line-height: 1.55; }
.guide__plan li { position: relative; padding-inline-start: 24px; }
.guide__plan li::before {
  content: ''; position: absolute; inset-inline-start: 0; top: 0.1em; width: 16px; height: 16px; background: var(--carrier);
  -webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 12l5 5L20 7'/%3E%3C/svg%3E") center / contain no-repeat;
  mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 12l5 5L20 7'/%3E%3C/svg%3E") center / contain no-repeat;
}
.guide__plan-link { display: inline-flex; align-items: center; gap: 6px; max-width: 100%; color: var(--carrier); font-size: 12.5px; font-weight: 600; text-decoration: none; overflow-wrap: anywhere; }
a.guide__plan-link { align-self: flex-start; padding: 7px 10px; margin-inline-start: -10px; border-radius: 8px; transition: background 0.2s; }
a.guide__plan-link:hover { background: color-mix(in srgb, var(--carrier) 12%, transparent); }
span.guide__plan-link { margin-top: auto; color: var(--g-muted); font-weight: 500; }
.guide__disclaimer { margin: 14px 0 0; color: var(--g-muted); font-size: 11.5px; line-height: 1.55; }

/* ---------- Thiết bị / ứng dụng ---------- */
.guide__devices { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.guide__apps { display: grid; gap: 10px; }
.guide__device, .guide__app {
  color: var(--text-color, #fff); background: var(--g-surface); border: 1px solid var(--g-border);
  font: inherit; text-align: start; cursor: pointer;
  transition: transform 0.2s, border-color 0.2s, background 0.2s, box-shadow 0.2s;
}
.guide__device { position: relative; display: flex; flex-direction: column; align-items: flex-start; gap: 8px; min-height: 170px; padding: 18px; border-radius: 18px; }
.guide__device:hover, .guide__app:hover { transform: translateY(-2px); border-color: rgba(var(--g-accent-rgb), 0.55); background: rgba(var(--g-accent-rgb), 0.07); box-shadow: 0 10px 24px rgba(0, 0, 0, 0.12); }
.guide__device:active, .guide__app:active { transform: translateY(0); }
.guide__device.is-current { border-color: rgba(var(--g-accent-rgb), 0.55); background: rgba(var(--g-accent-rgb), 0.07); }
.guide__device-icon { display: inline-flex; align-items: center; justify-content: center; flex: none; width: 52px; height: 52px; margin-bottom: 6px; border-radius: 16px; color: var(--g-accent); background: rgba(var(--g-accent-rgb), 0.13); }
.guide__device-icon--android { color: #20b978; background: rgba(32, 185, 120, 0.12); }
.guide__device-icon--ios { color: var(--text-color, #fff); background: rgba(var(--g-accent-rgb), 0.1); }
.guide__device strong { font-size: 15px; }
.guide__device > span:not(.guide__device-icon) { color: var(--g-muted); font-size: 12.5px; line-height: 1.45; }
.guide__device-arrow { position: absolute; top: 20px; inset-inline-end: 16px; color: var(--g-muted); transition: transform 0.2s, color 0.2s; }
.guide__device:hover .guide__device-arrow, .guide__app:hover .guide__app-arrow { color: var(--g-accent); transform: translateX(3px); }

.guide__app { display: flex; align-items: center; gap: 14px; width: 100%; padding: 16px; border-radius: 16px; }
.guide__app-icon { display: inline-flex; align-items: center; justify-content: center; flex: none; width: 48px; height: 48px; border-radius: 14px; font-size: 20px; font-weight: 800; color: #fff; background: var(--g-accent); }
.guide__app-icon--v2rayng { background: #2f9e6b; }
.guide__app-icon--hypex { background: #2374db; }
.guide__app-icon--v2rayn { background: #3b6fd8; }
.guide__app-icon--happ { background: #735add; }
.guide__app-icon--shadowrocket { background: #3a86d1; }
.guide__app-copy { display: grid; gap: 3px; min-width: 0; flex: 1; }
.guide__app-copy strong, .guide__selected-app strong { font-size: 15px; }
.guide__app-copy > span, .guide__selected-app div > span { color: var(--g-muted); font-size: 12.5px; line-height: 1.45; }
.guide__app-copy small { display: inline-flex; align-items: center; gap: 4px; margin-top: 3px; color: var(--g-accent); font-size: 11.5px; font-weight: 600; }
.guide__app-arrow { flex: none; color: var(--g-muted); transition: transform 0.2s, color 0.2s; }

/* ---------- Cài đặt: hai cột ---------- */
.guide__install { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 28px; align-items: start; }
.guide__install-main { display: grid; gap: 12px; }
.guide__selected-app { display: flex; align-items: center; gap: 13px; padding: 14px; border: 1px solid rgba(var(--g-accent-rgb), 0.24); border-radius: 16px; background: rgba(var(--g-accent-rgb), 0.06); }
.guide__selected-app div { display: grid; gap: 3px; }
.guide__install-actions { display: grid; gap: 8px; }
.guide__action {
  display: flex; align-items: center; gap: 12px; box-sizing: border-box; width: 100%; padding: 10px 14px 10px 10px;
  border: 1px solid var(--g-border); border-radius: 14px; background: var(--g-surface); color: var(--text-color, #fff);
  font: inherit; font-size: 13.5px; font-weight: 700; text-align: start; text-decoration: none; cursor: pointer;
  transition: transform 0.15s, border-color 0.2s, background 0.2s, box-shadow 0.2s, filter 0.2s;
}
.guide__action:hover { border-color: rgba(var(--g-accent-rgb), 0.5); background: rgba(var(--g-accent-rgb), 0.08); }
.guide__action:active { transform: scale(0.985); }
.guide__action-icon { display: inline-flex; align-items: center; justify-content: center; flex: none; width: 38px; height: 38px; border-radius: 11px; color: var(--g-accent); background: rgba(var(--g-accent-rgb), 0.13); transition: color 0.2s, background 0.2s; }
.guide__action-label { flex: 1; min-width: 0; line-height: 1.35; }
.guide__action-arrow { flex: none; color: var(--g-muted); transition: transform 0.2s, color 0.2s; }
.guide__action:hover .guide__action-arrow { color: var(--g-accent); transform: translateX(3px); }
.guide__action.is-primary { border-color: transparent; background: var(--g-accent); color: #fff; box-shadow: 0 6px 18px rgba(var(--g-accent-rgb), 0.28); }
.guide__action.is-primary:hover { background: var(--g-accent); filter: brightness(1.07); }
.guide__action.is-primary .guide__action-icon { color: #fff; background: rgba(255, 255, 255, 0.2); }
.guide__action.is-primary .guide__action-arrow, .guide__action.is-primary:hover .guide__action-arrow { color: rgba(255, 255, 255, 0.88); }
.guide__action.is-success, .guide__action.is-primary.is-success { border-color: rgba(32, 185, 120, 0.5); background: rgba(32, 185, 120, 0.12); color: var(--text-color, #fff); box-shadow: none; filter: none; }
.guide__action.is-success .guide__action-icon, .guide__action.is-primary.is-success .guide__action-icon { color: #20b978; background: rgba(32, 185, 120, 0.18); }
.guide__action-message { margin: 0; padding: 10px 12px; border-radius: 10px; background: rgba(var(--g-accent-rgb), 0.08); color: var(--text-color, #fff); font-size: 12.5px; line-height: 1.5; }
.guide__instructions { display: grid; gap: 22px; margin: 0; padding: 0; list-style: none; }
.guide__instructions li { position: relative; display: flex; gap: 14px; }
.guide__instructions li:not(:last-child)::after { position: absolute; top: 36px; bottom: -18px; inset-inline-start: 15px; width: 2px; border-radius: 2px; background: rgba(var(--g-accent-rgb), 0.22); content: ''; }
.guide__instruction-number { z-index: 1; display: inline-flex; align-items: center; justify-content: center; flex: none; width: 32px; height: 32px; border-radius: 50%; color: var(--g-accent); background: var(--g-card); box-shadow: inset 0 0 0 1.5px rgba(var(--g-accent-rgb), 0.45); font-size: 13px; font-weight: 700; }
.guide__instructions strong { font-size: 14px; line-height: 32px; }
.guide__instructions p { margin: 0; color: var(--g-muted); font-size: 12.5px; line-height: 1.65; }

/* ---------- Motion ---------- */
.guide__content > *:not(.guide__hero-symbol):not(.guide__plans):not(.guide__devices):not(.guide__apps):not(.guide__install),
.guide__plans > *, .guide__devices > *, .guide__apps > *, .guide__install-main > *, .guide__instructions > li {
  animation: guide-rise 0.5s cubic-bezier(0.2, 0.8, 0.2, 1) both;
}
.guide__content > :nth-child(2) { animation-delay: 0.04s; }
.guide__content > :nth-child(3) { animation-delay: 0.08s; }
.guide__content > :nth-child(4) { animation-delay: 0.12s; }
.guide__content > :nth-child(5) { animation-delay: 0.16s; }
.guide__content > :nth-child(n + 6) { animation-delay: 0.2s; }
.guide__plans > *, .guide__devices > *, .guide__apps > *, .guide__install-main > *, .guide__instructions > li { animation-delay: calc(0.14s + var(--n, 0) * 0.07s); }
.guide__plans > :nth-child(2), .guide__devices > :nth-child(2), .guide__apps > :nth-child(2), .guide__install-main > :nth-child(2), .guide__instructions > :nth-child(2) { --n: 1; }
.guide__plans > :nth-child(3), .guide__devices > :nth-child(3), .guide__apps > :nth-child(3), .guide__install-main > :nth-child(3), .guide__instructions > :nth-child(3) { --n: 2; }
.guide__plans > :nth-child(n + 4), .guide__install-main > :nth-child(n + 4) { --n: 3; }
.guide__install-actions > * { animation: guide-rise 0.5s cubic-bezier(0.2, 0.8, 0.2, 1) both; animation-delay: calc(0.2s + var(--n, 0) * 0.07s); }
.guide__install-actions > :nth-child(2) { --n: 1; }
.guide__install-actions > :nth-child(3) { --n: 2; }
@keyframes guide-rise { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
@keyframes guide-pop { from { opacity: 0; transform: scale(0.8); } to { opacity: 1; transform: none; } }
.guide-forward-enter-active, .guide-forward-leave-active, .guide-backward-enter-active, .guide-backward-leave-active { transition: opacity 0.2s ease, transform 0.2s ease; }
.guide-forward-enter-from, .guide-backward-leave-to { opacity: 0; transform: translateX(16px); }
.guide-forward-leave-to, .guide-backward-enter-from { opacity: 0; transform: translateX(-16px); }
@keyframes guide-in { from { opacity: 0; transform: translateY(10px) scale(0.985); } to { opacity: 1; transform: none; } }
@keyframes guide-sheet { from { transform: translateY(40px); opacity: 0.6; } to { transform: none; opacity: 1; } }
@keyframes guide-pulse { to { box-shadow: 0 0 0 11px rgba(32, 185, 120, 0.08), 0 0 0 40px rgba(32, 185, 120, 0); } }

.guide button:focus-visible, .guide a:focus-visible { outline: 3px solid #78a2ff; outline-offset: 3px; }

/* ---------- Responsive ---------- */
@media (max-width: 700px) {
  .guide-overlay { align-items: flex-end; padding: env(safe-area-inset-top, 0px) 0 0; }
  .guide { width: 100%; max-height: 94vh; max-height: 94dvh; min-height: 0; border-radius: 22px 22px 0 0; border-bottom: 0; animation: guide-sheet 0.3s cubic-bezier(0.2, 0.8, 0.2, 1); }
  .guide__header { padding: 16px 14px 0 18px; }
  .guide__stepper { padding: 14px 18px; }
  .guide__content { padding: 22px 20px 26px; }
  .guide__content--hero { padding-block: 30px 32px; }
  .guide__footer { padding-inline: 18px; }
  .guide__install { grid-template-columns: 1fr; gap: 24px; }
}
@media (max-width: 480px) {
  .guide__stepper li:not(.is-active) .guide__stepper-label { display: none; }
}
@media (max-width: 560px) {
  .guide__devices { grid-template-columns: 1fr; }
  .guide__device { min-height: 0; display: grid; grid-template-columns: 52px 1fr auto; grid-template-rows: auto auto; gap: 3px 12px; align-items: center; padding: 13px; }
  .guide__device-icon { grid-row: 1 / 3; margin: 0; }
  .guide__device-arrow { position: static; grid-column: 3; grid-row: 1 / 3; }
  .guide__hero-actions .guide__button { flex: 1 1 100%; }
}
/* Màn hình lớn (PC) */
@media (min-width: 1100px) {
  .guide { width: min(780px, 100%); }
  .guide__header { padding-inline: 32px 28px; }
  .guide__stepper, .guide__footer { padding-inline: 32px; }
  .guide__content { padding-inline: 40px; }
}
/* Màn hình thấp: điện thoại xoay ngang */
@media (max-height: 560px) {
  .guide-overlay { align-items: center; padding: 8px; }
  .guide { max-height: 100%; min-height: 0; border-radius: 18px; border-bottom: 1px solid var(--g-border); animation: guide-in 0.28s cubic-bezier(0.2, 0.8, 0.2, 1); }
  .guide__header { padding-top: 10px; }
  .guide__stepper { padding-block: 8px; }
  .guide__stepper li:not(.is-active) .guide__stepper-label { display: none; }
  .guide__content { padding-block: 16px 18px; }
  .guide__content--hero { padding-block: 18px; }
  .guide__hero-symbol { width: 60px; height: 60px; margin-bottom: 26px; }
  .guide__footer { padding-block: 10px; }
}
/* Cảm ứng: vùng chạm lớn hơn, bỏ hiệu ứng hover bị kẹt */
@media (pointer: coarse) {
  .guide button, .guide a { -webkit-tap-highlight-color: transparent; touch-action: manipulation; }
  .guide__icon-button { width: 44px; height: 44px; }
  .guide__carrier { padding-block: 13px; }
  .guide__button { min-height: 48px; }
  .guide__action { min-height: 54px; }
}
@media (hover: none) {
  .guide__device:hover, .guide__app:hover, .guide__plan:hover { transform: none; box-shadow: none; }
  .guide__device:hover, .guide__app:hover { border-color: var(--g-border); background: var(--g-surface); }
  .guide__button--primary:hover, .guide__action.is-primary:hover { filter: none; }
}
/* Trình duyệt cũ chưa có color-mix() */
@supports not (color: color-mix(in srgb, red 50%, blue)) {
  .guide__plan-icon, .guide__plan-price, .guide__plan-badge { background: rgba(var(--g-accent-rgb), 0.14); }
  .guide__plan:hover, .guide__plan.is-popular { border-color: rgba(var(--g-accent-rgb), 0.5); }
}
@media (prefers-reduced-motion: reduce) {
  .guide, .guide *, .guide__hero-symbol--success { animation: none !important; }
  .guide *, .guide *::before, .guide *::after { transition: none !important; }
  .guide__device:hover, .guide__app:hover, .guide__plan:hover { transform: none; }
}
</style>
