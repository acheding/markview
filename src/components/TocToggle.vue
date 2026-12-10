<template>
    <!-- 目录收起 / 展开：窄屏（≤900px）目录本就隐藏，按钮随之不渲染 -->
    <button
        v-if="layout.isTocVisible.value"
        class="toolbar-action-button toc-toggle"
        type="button"
        v-tooltip="{ text: label, keys: shortcutLabel('toggle-toc') }"
        :aria-label="label"
        :aria-pressed="!layout.isTocCollapsed.value"
        @click="layout.setTocCollapsed(!layout.isTocCollapsed.value)"
    >
        <!-- 右侧栏图标：展开时侧栏实心，收起时只剩轮廓 -->
        <svg class="toc-toggle__icon" viewBox="0 0 16 16" aria-hidden="true">
            <rect x="2" y="2.75" width="12" height="10.5" rx="2" />
            <path d="M10 3v10" />
            <rect
                class="toc-toggle__panel"
                :class="{ 'is-collapsed': layout.isTocCollapsed.value }"
                x="10"
                y="3"
                width="3.5"
                height="10"
            />
        </svg>
    </button>
</template>

<script setup>
import { computed } from 'vue'
import { shortcutLabel } from '../composables/shortcuts.js'
import { t } from '../i18n/index.js'
import { useWorkspace } from '../workspace/workspaceKey.js'

const { layout } = useWorkspace()

const label = computed(() => (layout.isTocCollapsed.value ? t('toc.expand') : t('toc.collapse')))
</script>

<style scoped>
.toc-toggle__icon {
    width: 16px;
    height: 16px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-linejoin: round;
}

.toc-toggle__panel {
    fill: currentColor;
    stroke: none;
    opacity: 0.45;
    transition: opacity var(--duration-fast) ease;
}

.toc-toggle__panel.is-collapsed {
    opacity: 0;
}
</style>
