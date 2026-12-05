<template>
  <Teleport to="body">
    <div v-if="show" class="guide-overlay" @click.self="$emit('close')">
      <div
        ref="dialog"
        class="guide-modal"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="titleId"
        :aria-describedby="descriptionId"
      >
        <div class="guide-modal__header">
          <div class="guide-modal__progress" aria-hidden="true">
            <span
              v-for="mark in 7"
              :key="mark"
              class="guide-modal__progress-mark"
              :class="{ 'guide-modal__progress-mark--active': mark === 1 }"
            ></span>
          </div>
          <button
            ref="closeButton"
            type="button"
            class="guide-modal__close"
            :aria-label="$t('common.close')"
            @click="$emit('close')"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div class="guide-modal__content">
          <div class="guide-modal__icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M6 4.5A2.5 2.5 0 0 1 8.5 2H20v19H8.5A2.5 2.5 0 0 1 6 18.5z" />
              <path d="M6 18.5A2.5 2.5 0 0 1 8.5 16H20" />
            </svg>
          </div>
          <h2 :id="titleId" class="guide-modal__title">{{ $t('dashboard.guideModalTitle') }}</h2>
          <p :id="descriptionId" class="guide-modal__description">{{ $t('dashboard.guideModalDescription') }}</p>
          <button ref="startButton" type="button" class="guide-modal__start" @click="$emit('start')">
            <span>{{ $t('dashboard.guideModalStart') }}</span>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script>
import { nextTick, onBeforeUnmount, ref, useId, watch } from 'vue';

export default {
  name: 'InstructModal',
  props: {
    show: {
      type: Boolean,
      default: false
    }
  },
  emits: ['close', 'start'],
  setup(props, { emit }) {
    const dialog = ref(null);
    const closeButton = ref(null);
    const startButton = ref(null);
    const titleId = useId();
    const descriptionId = useId();
    let previousFocus = null;

    const restoreFocus = () => {
      if (previousFocus && previousFocus.isConnected) {
        previousFocus.focus();
      }
      previousFocus = null;
    };

    const handleKeydown = (event) => {
      if (!props.show) return;

      if (event.key === 'Escape') {
        event.preventDefault();
        emit('close');
        return;
      }

      if (event.key !== 'Tab' || !closeButton.value || !startButton.value) return;

      const focused = document.activeElement;
      if (!dialog.value.contains(focused)) {
        event.preventDefault();
        (event.shiftKey ? startButton.value : closeButton.value).focus();
      } else if (event.shiftKey && focused === closeButton.value) {
        event.preventDefault();
        startButton.value.focus();
      } else if (!event.shiftKey && focused === startButton.value) {
        event.preventDefault();
        closeButton.value.focus();
      }
    };

    watch(() => props.show, (show) => {
      if (show) {
        previousFocus = document.activeElement;
        document.addEventListener('keydown', handleKeydown);
        nextTick(() => {
          if (props.show) closeButton.value?.focus();
        });
      } else {
        document.removeEventListener('keydown', handleKeydown);
        restoreFocus();
      }
    }, { immediate: true, flush: 'post' });

    onBeforeUnmount(() => {
      document.removeEventListener('keydown', handleKeydown);
      restoreFocus();
    });

    return { dialog, closeButton, startButton, titleId, descriptionId };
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
  padding: 20px;
  background: rgba(4, 9, 20, 0.68);
  -webkit-backdrop-filter: blur(8px);
  backdrop-filter: blur(8px);
}

.guide-modal {
  position: relative;
  isolation: isolate;
  box-sizing: border-box;
  width: 100%;
  max-width: 560px;
  max-height: 100%;
  overflow: auto;
  padding: 18px 26px 48px;
  border: 1px solid var(--border-color, rgba(255, 255, 255, 0.1));
  border-radius: 26px;
  background: radial-gradient(ellipse at 50% 2%, rgba(var(--theme-color-rgb, 79, 134, 247), 0.16), transparent 52%),
    var(--card-background, #1e1e1e);
  box-shadow: 0 28px 80px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.08);
  color: var(--text-color, #fff);
}

.guide-modal__header {
  display: grid;
  grid-template-columns: 44px 1fr 44px;
  align-items: center;
}

.guide-modal__progress {
  grid-column: 2;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
}

.guide-modal__progress-mark {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: rgba(var(--text-color-rgb, 255, 255, 255), 0.2);
}

.guide-modal__progress-mark--active {
  width: 24px;
  background: var(--theme-color, #4f86f7);
  box-shadow: 0 0 12px rgba(var(--theme-color-rgb, 79, 134, 247), 0.45);
}

.guide-modal__close {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  padding: 0;
  border: 1px solid transparent;
  border-radius: 14px;
  background: rgba(var(--text-color-rgb, 255, 255, 255), 0.05);
  color: var(--secondary-text-color, #a7afbd);
  cursor: pointer;
  transition: background 0.2s, color 0.2s;
}

.guide-modal__close:hover {
  background: rgba(var(--text-color-rgb, 255, 255, 255), 0.1);
  color: var(--text-color, #fff);
}

.guide-modal__close svg {
  width: 20px;
  height: 20px;
}

.guide-modal__content {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 38px 16px 0;
  text-align: center;
}

.guide-modal__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  width: 96px;
  height: 96px;
  margin-bottom: 28px;
  border: 1px solid rgba(var(--theme-color-rgb, 79, 134, 247), 0.25);
  border-radius: 30px;
  background: linear-gradient(145deg, rgba(var(--theme-color-rgb, 79, 134, 247), 0.23), rgba(var(--theme-color-rgb, 79, 134, 247), 0.07));
  box-shadow: 0 12px 32px rgba(var(--theme-color-rgb, 79, 134, 247), 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.12);
  color: var(--theme-color, #4f86f7);
}

.guide-modal__icon svg {
  width: 40px;
  height: 40px;
}

.guide-modal__title {
  margin: 0;
  font-size: 26px;
  font-weight: 700;
  line-height: 1.3;
}

.guide-modal__description {
  max-width: 390px;
  margin: 12px 0 30px;
  color: var(--secondary-text-color, #a7afbd);
  font-size: 15px;
  line-height: 1.7;
}

.guide-modal__start {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  max-width: 100%;
  min-height: 50px;
  padding: 12px 22px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 14px;
  background: var(--theme-color, #4f86f7);
  box-shadow: 0 8px 24px rgba(var(--theme-color-rgb, 79, 134, 247), 0.25);
  color: #fff;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
}

.guide-modal__start:hover {
  transform: translateY(-2px);
  box-shadow: 0 12px 28px rgba(var(--theme-color-rgb, 79, 134, 247), 0.35);
}

.guide-modal__start svg {
  flex: none;
  width: 18px;
  height: 18px;
}

.guide-modal__close:focus-visible,
.guide-modal__start:focus-visible {
  outline: 3px solid #78a2ff;
  outline-offset: 3px;
}

@media (max-width: 480px) {
  .guide-overlay {
    padding: 16px;
  }

  .guide-modal {
    padding: 14px 16px 36px;
    border-radius: 22px;
  }

  .guide-modal__content {
    padding: 32px 4px 0;
  }

  .guide-modal__icon {
    width: 84px;
    height: 84px;
    margin-bottom: 24px;
    border-radius: 26px;
  }

  .guide-modal__title {
    font-size: 22px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .guide-modal__close,
  .guide-modal__start {
    transition: none;
  }

  .guide-modal__start:hover {
    transform: none;
  }
}
</style>
