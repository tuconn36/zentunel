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
        <aside class="guide__journey" aria-hidden="true">
          <div class="guide__emblem"><IconShieldLock :size="27" stroke-width="1.7" /></div>
          <div class="guide__journey-copy">
            <span class="guide__eyebrow">{{ $t('dashboard.guide.introBadge') }}</span>
            <h2>{{ $t('dashboard.guide.journeyTitle') }}</h2>
            <p>{{ $t('dashboard.guide.journeyDescription') }}</p>
          </div>
          <div class="guide__route">
            <div v-for="(milestone, index) in milestones" :key="milestone.key" class="guide__milestone" :class="{ 'is-active': activeMilestone === index, 'is-done': activeMilestone > index }">
              <span class="guide__milestone-icon"><component :is="milestone.icon" :size="18" stroke-width="1.8" /></span>
              <span>{{ $t(`dashboard.guide.${milestone.key}`) }}</span>
              <IconCheck v-if="activeMilestone > index" :size="15" class="guide__milestone-check" />
            </div>
          </div>
          <div class="guide__decoration" aria-hidden="true"><span></span><span></span><span></span></div>
        </aside>

        <div class="guide__main">
          <header class="guide__header">
            <div class="guide__header-leading">
              <button v-if="step > 1" type="button" class="guide__icon-button" :aria-label="$t('common.back')" @click="changeStep(step - 1)">
                <IconArrowLeft :size="19" />
              </button>
              <div class="guide__progress-info">
                <span>{{ $t('dashboard.guide.stepLabel', { current: step, total: 7 }) }}</span>
                <div class="guide__progress" aria-hidden="true"><span v-for="mark in 7" :key="mark" :class="{ 'is-filled': mark <= step }"></span></div>
              </div>
            </div>
            <button ref="closeButton" type="button" class="guide__icon-button" :aria-label="$t('common.close')" @click="$emit('close')"><IconX :size="20" /></button>
          </header>

          <div ref="scrollArea" class="guide__scroll">
            <Transition :name="stepDirection" mode="out-in" @after-enter="focusStep" @enter-cancelled="focusStep">
              <div :key="step" class="guide__content" :inert="transitioning">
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
                  <span class="guide__section-number">01 / 03</span>
                  <h2 :id="titleId" ref="stepTitle" class="guide__title" tabindex="-1">{{ $t('dashboard.guide.carrierTitle') }}</h2>
                  <p :id="descriptionId" class="guide__description">{{ $t('dashboard.guide.carrierDescription') }}</p>
                  <div class="guide__carriers" role="group" :aria-label="$t('dashboard.guide.carrierTitle')">
                    <button v-for="item in carriers" :key="item.id" type="button" class="guide__carrier" :class="{ 'is-selected': carrier === item.id }" :aria-pressed="carrier === item.id" @click="carrier = item.id">{{ item.name }}</button>
                  </div>
                  <div class="guide__notice"><IconAlertTriangle :size="19" /><span>{{ $t('dashboard.guide.carrierWarning') }}</span></div>
                  <div class="guide__plans">
                    <article v-for="plan in carrierPlans" :key="plan.name" class="guide__plan">
                      <div class="guide__plan-icon" aria-hidden="true"><IconDeviceMobile :size="20" /></div>
                      <div class="guide__plan-content">
                        <div class="guide__plan-heading"><strong>{{ plan.name }}</strong><span>{{ $t(plan.weekly ? 'dashboard.guide.priceWeek' : 'dashboard.guide.priceMonth', { price: plan.price }) }}</span></div>
                        <p>{{ $t(`dashboard.guide.${plan.description}`) }}</p>
                        <ul><li v-for="feature in plan.features" :key="feature">{{ $t(`dashboard.guide.${feature}`) }}</li></ul>
                        <a v-if="plan.message" class="guide__plan-link" :href="smsHref(plan)"><IconMessage :size="15" /> {{ $t('dashboard.guide.sms', { message: plan.message, number: plan.number }) }}</a>
                        <span v-else class="guide__plan-link"><IconInfoCircle :size="15" /> {{ $t('dashboard.guide.checkCarrier') }}</span>
                      </div>
                    </article>
                  </div>
                  <p class="guide__disclaimer">{{ $t('dashboard.guide.carrierDisclaimer') }}</p>
                  <button type="button" class="guide__button guide__button--primary guide__button--wide" @click="changeStep(4)">{{ $t('dashboard.guide.carrierContinue') }} <IconArrowRight :size="18" /></button>
                </template>

                <template v-else-if="step === 4">
                  <span class="guide__section-number">02 / 03</span>
                  <h2 :id="titleId" ref="stepTitle" class="guide__title" tabindex="-1">{{ $t('dashboard.guide.deviceTitle') }}</h2>
                  <p :id="descriptionId" class="guide__description">{{ $t('dashboard.guide.deviceDescription') }}</p>
                  <div class="guide__devices">
                    <button v-for="item in devices" :key="item.id" type="button" class="guide__device" @click="chooseDevice(item.id)">
                      <span class="guide__device-icon" :class="`guide__device-icon--${item.id}`"><component :is="item.icon" :size="32" stroke-width="1.6" /></span>
                      <strong>{{ item.name }}</strong><span>{{ $t(`dashboard.guide.${item.description}`) }}</span><IconArrowRight class="guide__device-arrow" :size="17" />
                    </button>
                  </div>
                  <button type="button" class="guide__button guide__button--text guide__docs-link" @click="$emit('start')"><IconFileText :size="18" /> {{ $t('dashboard.guide.finishDocs') }}</button>
                </template>

                <template v-else-if="step === 5">
                  <span class="guide__section-number">03 / 03</span>
                  <h2 :id="titleId" ref="stepTitle" class="guide__title" tabindex="-1">{{ $t('dashboard.guide.appTitle', { device: selectedDevice.name }) }}</h2>
                  <p :id="descriptionId" class="guide__description">{{ $t('dashboard.guide.appDescription') }}</p>
                  <div v-if="availableApps.length" class="guide__apps">
                    <button v-for="app in availableApps" :key="app.id" type="button" class="guide__app" @click="chooseApp(app)">
                      <span class="guide__app-icon" :class="`guide__app-icon--${app.id}`">{{ app.initial }}</span>
                      <span class="guide__app-copy"><strong>{{ app.name }}</strong><span>{{ $t(`dashboard.guide.${app.description}`) }}</span><small><IconCheck :size="14" /> {{ $t('dashboard.guide.appOneTap') }}</small></span>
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
                  <div class="guide__selected-app"><span class="guide__app-icon" :class="`guide__app-icon--${selectedApp.id}`">{{ selectedApp.initial }}</span><div><strong>{{ selectedApp.name }}</strong><span>{{ selectedDevice.name }}</span></div></div>
                  <div class="guide__install-actions">
                    <button type="button" class="guide__button guide__button--secondary" @click="downloadApp"><IconDownload :size="17" /> {{ $t('dashboard.guide.installDownload', { app: selectedApp.name }) }}</button>
                    <button type="button" class="guide__button guide__button--primary" @click="importApp"><IconLink :size="17" /> {{ $t('dashboard.guide.installImport', { app: selectedApp.name }) }}</button>
                    <button type="button" class="guide__button guide__button--secondary" @click="copySubscription"><IconCopy :size="17" /> {{ $t('dashboard.guide.installCopy') }}</button>
                  </div>
                  <p v-if="actionMessage" class="guide__action-message" role="status" aria-live="polite">{{ $t(`dashboard.guide.${actionMessage}`) }}</p>
                  <ol class="guide__instructions">
                    <li v-for="number in 3" :key="number"><span class="guide__instruction-number">{{ number }}</span><div><strong>{{ $t(`dashboard.guide.installStep${number}`) }}</strong><p>{{ $t(`dashboard.guide.installStep${number}Description`, { app: selectedApp.name }) }}</p></div></li>
                  </ol>
                  <button type="button" class="guide__button guide__button--primary guide__button--wide" @click="changeStep(7)"><IconCheck :size="18" /> {{ $t('dashboard.guide.installDone') }}</button>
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
        </div>
      </section>
    </div>
  </Teleport>
</template>

<script>
import { computed, nextTick, onBeforeUnmount, ref, useId, watch } from 'vue';
import {
  IconAlertTriangle, IconArrowLeft, IconArrowRight, IconBrandAndroid, IconBrandApple,
  IconBrandWindows, IconCheck, IconCopy, IconDeviceMobile, IconDownload, IconFileText,
  IconInfoCircle, IconLink, IconMessage, IconRefresh, IconShieldLock, IconShoppingCart, IconX
} from '@tabler/icons-vue';

const carriers = [
  { id: 'vinaphone', name: 'Vinaphone' },
  { id: 'viettel', name: 'Viettel' },
  { id: 'mobifone', name: 'Mobifone' }
];

// Package details come from the supplied reference images and may change.
const plans = {
    viettel: [
    { name: 'T15KN', price: '15.000', weekly: true, description: 'weeklyDescription', features: ['weeklyFeature1', 'weeklyFeature2'], message: 'T15KN', number: '191' },
    { name: 'TikTok 50K', price: '50.000', description: 'tiktokDescription', features: ['tiktokFeature1', 'tiktokFeature2'], message: 'T50K', number: '191' },
    { name: 'MXH100', price: '100.000', description: 'mxhDescription', features: ['mxhFeature'] }
  ],
  vinaphone: [
    { name: '0 NỀN', price: '0', description: 'zeroDescription', features: ['zeroFeature'] },
    { name: 'TK30', price: '30.000', description: 'tkDescription', features: ['tkFeature1', 'tkFeature2'], message: 'TK30', number: '888' }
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

const apps = {
  android: [
    { id: 'v2rayng', name: 'V2rayNG', initial: 'V', description: 'appV2rayDescription' },
    { id: 'happ', name: 'Happ', initial: 'H', description: 'appHappDescription' }
  ],
  ios: [
    { id: 'shadowrocket', name: 'Shadowrocket', initial: 'S', description: 'appShadowrocketDescription' },
    { id: 'happ', name: 'Happ', initial: 'H', description: 'appHappDescription' }
  ],
  windows: []
};

export default {
  name: 'InstructModal',
  components: {
    IconAlertTriangle, IconArrowLeft, IconArrowRight, IconCheck, IconCopy, IconDeviceMobile,
    IconDownload, IconFileText, IconInfoCircle, IconLink, IconMessage, IconRefresh,
    IconShieldLock, IconShoppingCart, IconX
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
    const titleId = useId();
    const descriptionId = useId();
    const milestones = [
      { key: 'journeyPlan', icon: IconShoppingCart },
      { key: 'journeyDevice', icon: IconDeviceMobile },
      { key: 'journeyConnect', icon: IconShieldLock }
    ];
    const activeMilestone = computed(() => step.value < 4 ? 0 : step.value < 6 ? 1 : 2);
    const carrierPlans = computed(() => plans[carrier.value]);
    const selectedDevice = computed(() => devices.find((item) => item.id === device.value));
    const availableApps = computed(() => apps[device.value]);
    let previousFocus = null;

    const changeStep = (nextStep) => {
      if (transitioning.value || nextStep === step.value) return;
      closeButton.value?.focus();
      scrollArea.value?.querySelector('.guide__content')?.setAttribute('inert', '');
      transitioning.value = true;
      stepDirection.value = nextStep > step.value ? 'guide-forward' : 'guide-backward';
      step.value = nextStep;
      actionMessage.value = '';
      if (scrollArea.value) scrollArea.value.scrollTop = 0;
    };
    const chooseDevice = (id) => {
      device.value = id;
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
        carrier.value = 'vinaphone';
        device.value = 'android';
        selectedApp.value = apps.android[0];
        actionMessage.value = '';
        previousFocus = document.activeElement;
        document.addEventListener('keydown', handleKeydown);
        nextTick(() => { if (props.show) closeButton.value?.focus(); });
      } else {
        document.removeEventListener('keydown', handleKeydown);
        restoreFocus();
      }
    }, { immediate: true, flush: 'post' });
    onBeforeUnmount(() => {
      document.removeEventListener('keydown', handleKeydown);
      restoreFocus();
    });

    return {
      dialog, scrollArea, closeButton, stepTitle, step, stepDirection, transitioning, titleId, descriptionId,
      milestones, activeMilestone, carriers, carrier, carrierPlans, devices, selectedDevice,
      availableApps, selectedApp, actionMessage, changeStep, chooseDevice, chooseApp, focusStep, smsHref,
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
  background: rgba(5, 10, 22, 0.7);
  -webkit-backdrop-filter: blur(10px);
  backdrop-filter: blur(10px);
}

.guide {
  position: relative;
  display: grid;
  grid-template-columns: 228px minmax(0, 1fr);
  width: min(900px, 100%);
  max-height: min(780px, 100%);
  min-height: min(550px, 100%);
  overflow: hidden;
  border: 1px solid var(--border-color, rgba(255, 255, 255, 0.1));
  border-radius: 26px;
  background: var(--card-background, #1e1e1e);
  color: var(--text-color, #fff);
  box-shadow: 0 32px 100px rgba(0, 0, 0, 0.4);
}

.guide__journey {
  position: relative;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: 30px 23px;
  background: linear-gradient(155deg, rgba(var(--theme-color-rgb, 79, 134, 247), 0.23), rgba(var(--theme-color-rgb, 79, 134, 247), 0.04) 80%);
  border-inline-end: 1px solid var(--border-color, rgba(255, 255, 255, 0.1));
}

.guide__emblem, .guide__hero-symbol, .guide__milestone-icon, .guide__plan-icon, .guide__device-icon, .guide__app-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  color: var(--theme-color, #4f86f7);
  background: rgba(var(--theme-color-rgb, 79, 134, 247), 0.13);
}
.guide__emblem { width: 50px; height: 50px; border-radius: 16px; }
.guide__journey-copy { margin-top: 35px; }
.guide__eyebrow, .guide__section-number { color: var(--secondary-text-color, #a7afbd); font-size: 10px; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase; }
.guide__eyebrow--accent, .guide__section-number { color: var(--theme-color, #4f86f7); }
.guide__journey h2 { margin: 9px 0; font-size: 22px; line-height: 1.25; }
.guide__journey p { margin: 0; color: var(--secondary-text-color, #a7afbd); font-size: 13px; line-height: 1.6; }
.guide__route { display: grid; gap: 12px; margin-top: 38px; }
.guide__milestone { display: flex; align-items: center; gap: 10px; color: var(--secondary-text-color, #a7afbd); font-size: 13px; font-weight: 600; }
.guide__milestone.is-active { color: var(--text-color, #fff); }
.guide__milestone-icon { width: 34px; height: 34px; border-radius: 11px; opacity: 0.55; }
.guide__milestone.is-active .guide__milestone-icon, .guide__milestone.is-done .guide__milestone-icon { opacity: 1; }
.guide__milestone-check { margin-inline-start: auto; color: var(--theme-color, #4f86f7); }
.guide__decoration { position: absolute; right: -84px; bottom: -90px; width: 250px; height: 250px; border: 1px solid rgba(var(--theme-color-rgb, 79, 134, 247), 0.18); border-radius: 50%; pointer-events: none; }
.guide__decoration span { position: absolute; inset: 25px; border: 1px solid rgba(var(--theme-color-rgb, 79, 134, 247), 0.15); border-radius: 50%; }
.guide__decoration span:nth-child(2) { inset: 50px; }
.guide__decoration span:nth-child(3) { inset: 75px; background: rgba(var(--theme-color-rgb, 79, 134, 247), 0.08); }

.guide__main { display: flex; flex-direction: column; min-width: 0; min-height: 0; }
.guide__header { display: flex; align-items: center; justify-content: space-between; gap: 14px; padding: 20px 26px 15px; }
.guide__header-leading { display: flex; align-items: center; gap: 13px; min-width: 0; }
.guide__icon-button { display: inline-flex; align-items: center; justify-content: center; flex: none; width: 40px; height: 40px; padding: 0; border: 1px solid var(--border-color, rgba(255, 255, 255, 0.1)); border-radius: 13px; color: var(--secondary-text-color, #a7afbd); background: transparent; cursor: pointer; }
.guide__icon-button:hover { color: var(--text-color, #fff); background: rgba(var(--theme-color-rgb, 79, 134, 247), 0.1); }
.guide__progress-info { display: grid; gap: 7px; color: var(--secondary-text-color, #a7afbd); font-size: 11px; font-weight: 700; }
.guide__progress { display: flex; gap: 4px; }
.guide__progress span { width: 21px; height: 4px; border-radius: 4px; background: rgba(var(--theme-color-rgb, 79, 134, 247), 0.18); transition: background 0.25s; }
.guide__progress span.is-filled { background: var(--theme-color, #4f86f7); }
.guide__scroll { min-height: 0; flex: 1; overflow-y: auto; overscroll-behavior: contain; }
.guide__content { box-sizing: border-box; padding: 28px 32px 34px; }
.guide__hero-symbol { width: 76px; height: 76px; margin-bottom: 24px; border: 1px solid rgba(var(--theme-color-rgb, 79, 134, 247), 0.2); border-radius: 25px; box-shadow: 0 12px 30px rgba(var(--theme-color-rgb, 79, 134, 247), 0.12); }
.guide__hero-symbol--cart { border-radius: 22px 28px 22px 28px; }
.guide__hero-symbol--success { color: #20b978; background: rgba(32, 185, 120, 0.12); border-color: rgba(32, 185, 120, 0.2); }
.guide__title { margin: 8px 0 0; font-size: clamp(22px, 3vw, 30px); line-height: 1.25; letter-spacing: -0.025em; }
.guide__title:focus { outline: none; }
.guide__description { max-width: 510px; margin: 10px 0 24px; color: var(--secondary-text-color, #a7afbd); font-size: 14px; line-height: 1.65; }
.guide__hero-actions, .guide__install-actions { display: flex; flex-wrap: wrap; gap: 10px; }
.guide__hero-actions { margin-top: 30px; }
.guide__button { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 46px; padding: 11px 17px; border: 1px solid transparent; border-radius: 13px; font: inherit; font-size: 13px; font-weight: 700; line-height: 1.4; cursor: pointer; transition: transform 0.2s, background 0.2s, box-shadow 0.2s; }
.guide__button:hover { transform: translateY(-2px); }
.guide__button--primary { color: #fff; background: var(--theme-color, #4f86f7); box-shadow: 0 8px 20px rgba(var(--theme-color-rgb, 79, 134, 247), 0.2); }
.guide__button--secondary { color: var(--text-color, #fff); background: rgba(var(--theme-color-rgb, 79, 134, 247), 0.05); border-color: var(--border-color, rgba(255, 255, 255, 0.12)); }
.guide__button--text { color: var(--secondary-text-color, #a7afbd); background: transparent; }
.guide__docs-link { margin-top: 15px; }
.guide__button--wide { width: 100%; margin-top: 20px; }

.guide__carriers { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 4px; padding: 4px; border-radius: 14px; background: rgba(var(--theme-color-rgb, 79, 134, 247), 0.07); }
.guide__carrier { min-width: 0; padding: 11px 5px; border: 1px solid transparent; border-radius: 11px; background: transparent; color: var(--secondary-text-color, #a7afbd); font: inherit; font-size: 13px; font-weight: 700; cursor: pointer; }
.guide__carrier.is-selected { color: var(--text-color, #fff); background: var(--card-background, #1e1e1e); border-color: var(--border-color, rgba(255, 255, 255, 0.1)); box-shadow: 0 3px 10px rgba(0, 0, 0, 0.08); }
.guide__notice { display: flex; align-items: flex-start; gap: 10px; margin: 15px 0; padding: 12px 14px; border: 1px solid rgba(232, 150, 31, 0.3); border-radius: 12px; background: rgba(232, 150, 31, 0.08); font-size: 12px; line-height: 1.5; }
.guide__notice svg { flex: none; color: #e8961f; }
.guide__plans, .guide__apps { display: grid; gap: 10px; }
.guide__plan { display: flex; gap: 13px; padding: 15px; border: 1px solid var(--border-color, rgba(255, 255, 255, 0.1)); border-radius: 15px; background: rgba(var(--theme-color-rgb, 79, 134, 247), 0.025); }
.guide__plan-icon { width: 38px; height: 38px; border-radius: 12px; }
.guide__plan-content { min-width: 0; flex: 1; }
.guide__plan-heading { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 4px 10px; font-size: 14px; }
.guide__plan-heading span { color: var(--theme-color, #4f86f7); font-size: 12px; font-weight: 700; }
.guide__plan-content p { margin: 4px 0; color: var(--secondary-text-color, #a7afbd); font-size: 12px; }
.guide__plan-content ul { margin: 9px 0; padding-inline-start: 16px; font-size: 12px; line-height: 1.6; }
.guide__plan-content li::marker { color: var(--theme-color, #4f86f7); }
.guide__plan-link { display: inline-flex; align-items: center; gap: 6px; color: var(--theme-color, #4f86f7); font-size: 12px; text-decoration: none; }
.guide__plan-link[href]:hover { text-decoration: underline; }
.guide__disclaimer { margin: 12px 0 0; color: var(--secondary-text-color, #a7afbd); font-size: 11px; line-height: 1.5; }

.guide__devices { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.guide__device { position: relative; display: flex; flex-direction: column; align-items: flex-start; gap: 9px; min-height: 160px; padding: 17px; border: 1px solid var(--border-color, rgba(255, 255, 255, 0.1)); border-radius: 16px; text-align: start; color: var(--text-color, #fff); background: rgba(var(--theme-color-rgb, 79, 134, 247), 0.025); font: inherit; cursor: pointer; transition: transform 0.2s, border-color 0.2s, background 0.2s; }
.guide__device:hover, .guide__app:hover { transform: translateY(-2px); border-color: rgba(var(--theme-color-rgb, 79, 134, 247), 0.55); background: rgba(var(--theme-color-rgb, 79, 134, 247), 0.07); }
.guide__device-icon { width: 48px; height: 48px; border-radius: 15px; }
.guide__device-icon--android { color: #20b978; background: rgba(32, 185, 120, 0.11); }
.guide__device-icon--ios { color: var(--text-color, #fff); background: rgba(var(--theme-color-rgb, 79, 134, 247), 0.09); }
.guide__device strong { font-size: 14px; }
.guide__device > span:not(.guide__device-icon) { color: var(--secondary-text-color, #a7afbd); font-size: 12px; line-height: 1.4; }
.guide__device-arrow { position: absolute; top: 20px; right: 15px; color: var(--secondary-text-color, #a7afbd); }
.guide__app { display: flex; align-items: center; gap: 14px; width: 100%; padding: 15px; border: 1px solid var(--border-color, rgba(255, 255, 255, 0.1)); border-radius: 15px; color: var(--text-color, #fff); background: rgba(var(--theme-color-rgb, 79, 134, 247), 0.025); text-align: start; font: inherit; cursor: pointer; transition: transform 0.2s, border-color 0.2s, background 0.2s; }
.guide__app-icon { width: 48px; height: 48px; border-radius: 15px; font-size: 20px; font-weight: 800; }
.guide__app-icon--hypex { color: #fff; background: #2374db; }
.guide__app-icon--happ { color: #fff; background: #735add; }
.guide__app-icon--shadowrocket { color: #fff; background: #3a86d1; }
.guide__app-copy { display: grid; gap: 3px; min-width: 0; flex: 1; }
.guide__app-copy strong, .guide__selected-app strong { font-size: 14px; }
.guide__app-copy > span, .guide__selected-app div > span { color: var(--secondary-text-color, #a7afbd); font-size: 12px; }
.guide__app-copy small { display: inline-flex; align-items: center; gap: 4px; margin-top: 4px; color: var(--theme-color, #4f86f7); font-size: 11px; }
.guide__app-arrow { flex: none; color: var(--secondary-text-color, #a7afbd); }
.guide__selected-app { display: flex; align-items: center; gap: 13px; margin-bottom: 14px; padding: 14px; border: 1px solid rgba(var(--theme-color-rgb, 79, 134, 247), 0.22); border-radius: 15px; background: rgba(var(--theme-color-rgb, 79, 134, 247), 0.06); }
.guide__selected-app div { display: grid; gap: 4px; }
.guide__install-actions .guide__button { flex: 1 1 auto; }
.guide__action-message { margin: 12px 0 0; color: var(--secondary-text-color, #a7afbd); font-size: 12px; line-height: 1.5; }
.guide__instructions { display: grid; gap: 20px; margin: 24px 0 0; padding: 0; list-style: none; }
.guide__instructions li { position: relative; display: flex; gap: 13px; }
.guide__instructions li:not(:last-child)::after { position: absolute; top: 32px; bottom: -20px; left: 15px; width: 1px; background: rgba(var(--theme-color-rgb, 79, 134, 247), 0.25); content: ''; }
.guide__instruction-number { display: inline-flex; align-items: center; justify-content: center; flex: none; width: 30px; height: 30px; border: 1px solid rgba(var(--theme-color-rgb, 79, 134, 247), 0.4); border-radius: 50%; color: var(--theme-color, #4f86f7); font-size: 12px; font-weight: 700; }
.guide__instructions strong { font-size: 13px; }
.guide__instructions p { margin: 5px 0 0; color: var(--secondary-text-color, #a7afbd); font-size: 12px; line-height: 1.6; }

.guide-forward-enter-active, .guide-forward-leave-active, .guide-backward-enter-active, .guide-backward-leave-active { transition: opacity 0.2s ease, transform 0.2s ease; }
.guide-forward-enter-from, .guide-backward-leave-to { opacity: 0; transform: translateX(18px); }
.guide-forward-leave-to, .guide-backward-enter-from { opacity: 0; transform: translateX(-18px); }
.guide button:focus-visible, .guide a:focus-visible { outline: 3px solid #78a2ff; outline-offset: 3px; }
@media (max-width: 700px) {
  .guide-overlay { padding: 14px; }
  .guide { display: flex; flex-direction: column; min-height: 0; max-height: 100%; border-radius: 22px; }
  .guide__journey { flex-direction: row; align-items: center; gap: 12px; padding: 14px 18px; border-inline-end: 0; border-bottom: 1px solid var(--border-color, rgba(255, 255, 255, 0.1)); }
  .guide__emblem { width: 40px; height: 40px; border-radius: 13px; }
  .guide__journey-copy { margin: 0; }
  .guide__journey h2 { margin: 2px 0 0; font-size: 15px; }
  .guide__journey p, .guide__route, .guide__decoration { display: none; }
  .guide__eyebrow { font-size: 9px; }
  .guide__header { padding: 14px 18px 6px; }
  .guide__content { padding: 24px 20px 26px; }
}
@media (max-width: 480px) {
  .guide__devices { grid-template-columns: 1fr; }
  .guide__device { min-height: 0; display: grid; grid-template-columns: 48px 1fr auto; grid-template-rows: auto auto; gap: 3px 12px; align-items: center; padding: 13px; }
  .guide__device-icon { grid-row: 1 / 3; }
  .guide__device-arrow { position: static; grid-column: 3; grid-row: 1 / 3; }
  .guide__hero-actions .guide__button, .guide__install-actions .guide__button { flex: 1 1 100%; }
  .guide__progress span { width: 16px; }
}
@media (prefers-reduced-motion: reduce) {
  .guide__progress span, .guide__button, .guide__device, .guide__app, .guide-forward-enter-active, .guide-forward-leave-active, .guide-backward-enter-active, .guide-backward-leave-active { transition: none; }
  .guide__button:hover, .guide__device:hover, .guide__app:hover { transform: none; }
}
</style>
