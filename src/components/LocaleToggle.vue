<template>
    <!-- 按钮显示「目标语言」（中文界面显示 EN，英文界面显示 中），看不懂当前语言的人也认得出 -->
    <button
        class="locale-toggle"
        type="button"
        v-tooltip="{ text: t('locale.toggleTooltip'), keys: shortcutLabel('locale') }"
        :aria-label="t('locale.toggleAria')"
        :lang="locale === 'zh' ? 'en' : 'zh-CN'"
        @click="toggleLocale"
    >
        <Transition name="locale-label" mode="out-in">
            <span :key="locale" class="locale-toggle__label">{{ t('locale.toggleLabel') }}</span>
        </Transition>
    </button>
</template>

<script setup>
import { shortcutLabel } from '../composables/shortcuts.js'
import { useI18n } from '../i18n/index.js'

const { locale, t, toggleLocale } = useI18n()
</script>

<style scoped>
.locale-toggle {
    display: inline-grid;
    place-items: center;
    width: 34px;
    height: 34px;
    flex-shrink: 0;
    padding: 0;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    background: var(--color-surface);
    color: var(--color-muted);
    font-family: inherit;
    font-size: var(--font-size-sm);
    font-weight: 650;
    letter-spacing: 0.02em;
    cursor: pointer;
    box-shadow: 0 1px 2px rgb(15 23 42 / 4%);
    transition:
        transform var(--duration-fast) ease,
        background var(--duration-fast) ease,
        border-color var(--duration-fast) ease,
        color var(--duration-fast) ease,
        box-shadow var(--duration-fast) ease;
}

.locale-toggle:hover {
    border-color: color-mix(in srgb, var(--color-accent) 38%, transparent);
    background: var(--color-surface-active);
    color: var(--color-accent);
    box-shadow: 0 6px 14px rgb(var(--color-accent-channel) / 12%);
}

.locale-toggle:focus-visible {
    outline: 2px solid color-mix(in srgb, var(--color-accent) 42%, transparent);
    outline-offset: 2px;
}

.locale-toggle__label {
    line-height: 1;
}

.locale-label-enter-active,
.locale-label-leave-active {
    transition:
        transform 0.16s ease,
        opacity 0.16s ease;
}

.locale-label-enter-from {
    opacity: 0;
    transform: translateY(4px);
}

.locale-label-leave-to {
    opacity: 0;
    transform: translateY(-4px);
}

@media (prefers-reduced-motion: reduce) {
    .locale-label-enter-active,
    .locale-label-leave-active {
        transition: none;
    }
}
</style>
