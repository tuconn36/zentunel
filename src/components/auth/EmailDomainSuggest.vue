<template>
  <div class="email-suggest-wrap">
    <slot />
    <ul v-if="visible && suggestions.length" class="email-suggest-list">
      <li
        v-for="domain in suggestions"
        :key="domain"
        class="email-suggest-item"
        @mousedown.prevent="pick(domain)"
      >
        {{ prefix }}@{{ domain }}
      </li>
    </ul>
  </div>
</template>

<script>
import { computed, ref, watch } from 'vue';

const DEFAULT_DOMAINS = [
  'gmail.com',
  'yahoo.com',
  'outlook.com',
  'hotmail.com',
  'icloud.com'
];

export default {
  name: 'EmailDomainSuggest',
  props: {
    modelValue: {
      type: String,
      default: ''
    }
  },
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    const open = ref(true);

    const atIndex = computed(() => String(props.modelValue || '').indexOf('@'));
    const prefix = computed(() => {
      const value = String(props.modelValue || '');
      const index = atIndex.value;
      return index >= 0 ? value.slice(0, index) : value;
    });
    const typedDomain = computed(() => {
      const value = String(props.modelValue || '');
      const index = atIndex.value;
      return index >= 0 ? value.slice(index + 1).toLowerCase() : '';
    });
    const suggestions = computed(() => {
      if (atIndex.value < 0 || !prefix.value) return [];
      return DEFAULT_DOMAINS.filter((domain) => domain.startsWith(typedDomain.value) && domain !== typedDomain.value);
    });
    const visible = computed(() => open.value && suggestions.value.length > 0);

    watch(() => props.modelValue, () => {
      open.value = true;
    });

    const pick = (domain) => {
      emit('update:modelValue', `${prefix.value}@${domain}`);
      open.value = false;
    };

    return { prefix, suggestions, visible, pick };
  }
};
</script>

<style scoped>
.email-suggest-wrap {
  position: relative;
  width: 100%;
}

.email-suggest-list {
  position: absolute;
  left: 0;
  right: 0;
  top: calc(100% + 6px);
  z-index: 20;
  margin: 0;
  padding: 6px;
  list-style: none;
  border-radius: 12px;
  border: 1px solid var(--border-color);
  background: var(--card-bg-color, var(--card-background, var(--background-color)));
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.18);
  backdrop-filter: blur(10px);
}

.email-suggest-item {
  padding: 9px 12px;
  border-radius: 8px;
  font-size: 14px;
  color: var(--text-color);
  cursor: pointer;
}

.email-suggest-item:hover {
  background: rgba(var(--theme-color-rgb), 0.12);
  color: var(--theme-color);
}
</style>
