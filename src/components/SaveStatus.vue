<template>
    <Transition name="save-status" mode="out-in">
        <!-- 需用户处置（待授权 / 文件丢失）：胶囊按钮，点击在用户手势内重新请求权限或唤起处置弹窗 -->
        <button
            v-if="view.kind === 'action'"
            :key="view.label"
            class="save-status save-status--action"
            type="button"
            @click="runAction"
        >
            {{ view.label }}
        </button>

        <!-- 需要知情但无可操作入口（保存失败 / 仅内存保存）：直接露出文字 -->
        <span
            v-else-if="view.kind === 'alert'"
            :key="view.label"
            class="save-status save-status--alert"
            :class="`is-${view.tone}`"
            role="status"
        >
            {{ view.label }}
        </span>

        <!-- 常态（已保存 / 保存中 / 未写回）：只占一个图标位，悬停看文字，避免挤压文件名、随输入跳动。
             已保存的对勾只在刚保存完时闪现，随后淡出：常驻的对勾紧挨下拉箭头，两个细线小图标并排显得杂乱 -->
        <span
            v-else
            :key="view.kind"
            class="save-status save-status--quiet"
            :class="[`is-${view.kind}`, { 'is-fresh': freshSave }]"
            role="img"
            :aria-label="view.label"
            v-tooltip="view.label"
        >
            <svg v-if="view.kind === 'saved'" viewBox="0 0 16 16" aria-hidden="true">
                <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
            </svg>
            <span v-else class="save-status__dot" aria-hidden="true" />
        </span>
    </Transition>
</template>

<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { SAVE_STATUS } from '../core/documents/persistenceScheduler.js'
import { shortcutLabel } from '../composables/shortcuts.js'
import { t } from '../i18n/index.js'
import { FILE_LINK_STATUS } from '../workspace/fileSession.js'
import { useWorkspace } from '../workspace/workspaceKey.js'

const { documents, disk } = useWorkspace()

// 活动文档关联了本地文件时优先展示文件维度状态（写回 / 未写回 / 授权），
// 但 IndexedDB 保存失败是数据安全信号，始终优先露出。
const view = computed(() => {
    const saveStatus = documents.saveStatus.value
    const fileStatus = disk.activeStatus.value

    if (saveStatus === SAVE_STATUS.FAILED)
        return { kind: 'alert', tone: 'danger', label: documents.saveStatusLabel.value }

    if (fileStatus) {
        const label = disk.activeStatusLabel.value
        if (fileStatus === FILE_LINK_STATUS.PERMISSION || fileStatus === FILE_LINK_STATUS.MISSING) {
            return { kind: 'action', action: fileStatus, label }
        }
        if (fileStatus === FILE_LINK_STATUS.WRITING) return { kind: 'busy', label }
        if (fileStatus === FILE_LINK_STATUS.DIRTY)
            return { kind: 'dirty', label: t('saveStatus.dirtyHint', { label, shortcut: shortcutLabel('save') }) }
        return { kind: 'saved', label }
    }

    const label = documents.saveStatusLabel.value
    if (saveStatus === SAVE_STATUS.MEMORY_ONLY) return { kind: 'alert', tone: 'warning', label }
    if (saveStatus === SAVE_STATUS.SAVING) return { kind: 'busy', label }
    if (saveStatus === SAVE_STATUS.UNSAVED) return { kind: 'pending', label }
    return { kind: 'saved', label }
})

const runAction = () => {
    if (view.value.action === FILE_LINK_STATUS.PERMISSION) disk.requestActivePermission()
    else if (view.value.action === FILE_LINK_STATUS.MISSING) disk.resolveMissingFile()
}

// 刚由「未保存 / 保存中 / 未写回」转为已保存时闪现对勾，片刻后淡出。
// 切换文档也会触发一次立即落盘（未保存 → 已保存），那不是用户的编辑被保存，不闪。
const FRESH_SAVE_MS = 1500
const SWITCH_QUIET_MS = 800
const freshSave = ref(false)
let freshTimer = null
let lastSwitchAt = 0

watch(documents.activeFileId, () => {
    lastSwitchAt = Date.now()
    freshSave.value = false
})

watch(
    () => view.value.kind,
    (kind, prevKind) => {
        clearTimeout(freshTimer)
        freshSave.value = kind === 'saved' && prevKind !== 'saved' && Date.now() - lastSwitchAt > SWITCH_QUIET_MS
        if (freshSave.value) {
            freshTimer = setTimeout(() => {
                freshSave.value = false
            }, FRESH_SAVE_MS)
        }
    }
)

onBeforeUnmount(() => clearTimeout(freshTimer))
</script>

<style scoped>
.save-status {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    font-size: var(--font-size-sm);
    font-weight: 600;
    line-height: 1.2;
    white-space: nowrap;
}

.save-status--quiet {
    width: 16px;
    height: 16px;
    color: var(--color-subtle);
    cursor: default;
}

.save-status--quiet svg {
    width: 14px;
    height: 14px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
}

/* 已保存：静止时不显示对勾（图标位仍保留，悬停可看文字），只在刚保存完时短暂出现再缓缓淡出 */
.save-status--quiet.is-saved svg {
    opacity: 0;
    transition: opacity 0.6s ease;
}

.save-status--quiet.is-saved.is-fresh svg {
    opacity: 1;
    transition: none;
}

.save-status__dot {
    width: 6px;
    height: 6px;
    border-radius: var(--radius-full);
    background: currentColor;
}

/* 待写入 IndexedDB：防抖窗口内的过渡态，淡色静止圆点 */
.save-status--quiet.is-pending {
    color: var(--color-subtle);
}

/* 未写回磁盘：需要用户 Ctrl+S，比待保存更醒目 */
.save-status--quiet.is-dirty {
    color: var(--color-warning);
}

.save-status--quiet.is-dirty .save-status__dot {
    width: 7px;
    height: 7px;
}

/* 保存 / 写入中：呼吸圆点，明暗与缩放同步起伏 */
.save-status--quiet.is-busy {
    color: var(--color-accent);
}

.save-status--quiet.is-busy .save-status__dot {
    animation: save-dot-breathe 1.1s ease-in-out infinite;
}

@keyframes save-dot-breathe {
    50% {
        opacity: 0.35;
        transform: scale(0.72);
    }
}

.save-status--alert.is-danger {
    color: var(--color-danger);
}

.save-status--alert.is-warning {
    color: var(--color-warning);
}

.save-status--action {
    padding: 4px 9px;
    border: 1px solid color-mix(in srgb, var(--color-accent) 40%, transparent);
    border-radius: var(--radius-full);
    background: color-mix(in srgb, var(--color-accent) 10%, transparent);
    color: var(--color-accent);
    cursor: pointer;
    font: inherit;
    font-size: var(--font-size-sm);
    font-weight: 600;
    /* font 简写会把 line-height 重置为 normal（约 1.4），中文字形在高行盒内偏上，
       视觉上不居中；压回 1 让字形盒贴紧内容区，配合对称 padding 实现视觉居中 */
    line-height: 1;
    transition:
        background var(--duration-fast) ease,
        border-color var(--duration-fast) ease;
}

.save-status--action:hover {
    border-color: color-mix(in srgb, var(--color-accent) 60%, transparent);
    background: color-mix(in srgb, var(--color-accent) 16%, transparent);
}

/* 状态切换：出快进慢的轻微淡入淡出 */
.save-status-enter-active {
    transition: opacity var(--duration-fast) ease;
}

.save-status-leave-active {
    transition: opacity 0.08s ease;
}

.save-status-enter-from,
.save-status-leave-to {
    opacity: 0;
}
</style>
