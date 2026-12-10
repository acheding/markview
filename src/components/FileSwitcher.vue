<template>
    <div ref="switcherRef" class="file-switcher">
        <button
            class="file-switcher__trigger"
            type="button"
            :aria-expanded="isOpen"
            aria-haspopup="listbox"
            v-tooltip="{ text: t('fileSwitcher.switch'), align: 'start' }"
            @click="isOpen = !isOpen"
        >
            <span
                v-if="disk.isLinked(activeFileId)"
                class="file-switcher__link-badge"
                :style="{ '--icon-url': `url(${fileLinkIcon})` }"
                aria-hidden="true"
            />
            <span class="file-switcher__name">{{ activeFile?.name || t('fileSwitcher.untitled') }}</span>
            <span class="file-switcher__chevron" aria-hidden="true" />
        </button>

        <div
            v-if="isOpen"
            class="file-switcher__menu"
            :class="{ 'is-sorting': isSorting, 'is-selecting': selecting }"
            @contextmenu="blockContextMenuWhileDragging"
        >
            <div
                ref="listRef"
                class="file-switcher__list"
                role="listbox"
                :aria-multiselectable="selecting || undefined"
                @click.capture="swallowClickAfterDrag"
            >
                <TransitionGroup name="file-switcher-move">
                    <div
                        v-for="file in displayFiles"
                        :key="file.id"
                        :data-file-id="file.id"
                        class="file-switcher__option"
                        :class="{
                            'is-active': file.id === activeFileId,
                            'is-dragging': file.id === draggingId,
                            'is-checked': selecting && selectedIds.has(file.id)
                        }"
                        role="option"
                        :aria-selected="selecting ? selectedIds.has(file.id) : file.id === activeFileId"
                        @pointerdown="startDrag($event, file.id)"
                    >
                        <button
                            class="file-switcher__select"
                            type="button"
                            :title="file.name"
                            :aria-keyshortcuts="canSort ? 'Alt+ArrowUp Alt+ArrowDown' : undefined"
                            @click="handleRowClick(file.id)"
                            @keydown="handleRowKeydown($event, file.id)"
                        >
                            <span v-if="selecting" class="file-switcher__checkbox" aria-hidden="true" />
                            <span
                                v-if="disk.isLinked(file.id)"
                                class="file-switcher__link-badge"
                                :title="t('fileSwitcher.linked')"
                                :aria-label="t('fileSwitcher.linked')"
                                :style="{ '--icon-url': `url(${fileLinkIcon})` }"
                            />
                            <span class="file-switcher__select-name">{{ file.name }}</span>
                        </button>

                        <button
                            v-if="!selecting"
                            class="file-switcher__delete"
                            type="button"
                            v-tooltip="t('fileSwitcher.delete')"
                            :aria-label="t('fileSwitcher.delete')"
                            @click.stop="deleteFile(file)"
                        >
                            <span
                                class="file-switcher__delete-icon"
                                :style="{ '--icon-url': `url(${deleteFileIcon})` }"
                                aria-hidden="true"
                            />
                        </button>
                    </div>
                </TransitionGroup>
            </div>

            <!-- 单篇文档时排序与批量删除都无意义，不展示底栏；选择模式中途剩一篇时仍保留以便退出 -->
            <div v-if="files.length > 1 || selecting" class="file-switcher__footer">
                <template v-if="selecting">
                    <button class="file-switcher__footer-btn" type="button" @click="toggleSelectAll">
                        {{ allSelected ? t('fileSwitcher.deselectAll') : t('fileSwitcher.selectAll') }}
                    </button>
                    <span class="file-switcher__footer-spacer" />
                    <button class="file-switcher__footer-btn" type="button" @click="exitSelecting">
                        {{ t('fileSwitcher.cancel') }}
                    </button>
                    <button
                        class="file-switcher__footer-btn file-switcher__footer-btn--danger"
                        type="button"
                        :disabled="!selectedFiles.length"
                        @click="deleteSelected"
                    >
                        {{ t('fileSwitcher.deleteSelected', { n: selectedFiles.length }) }}
                    </button>
                </template>
                <template v-else>
                    <span class="file-switcher__hint" :title="t('fileSwitcher.reorderKeyboardHint')">
                        <span class="file-switcher__hint-fine">{{ t('fileSwitcher.dragHint') }}</span>
                        <span class="file-switcher__hint-coarse">{{ t('fileSwitcher.longPressHint') }}</span>
                    </span>
                    <button class="file-switcher__footer-btn" type="button" @click="enterSelecting">
                        {{ t('fileSwitcher.batchDelete') }}
                    </button>
                </template>
            </div>
        </div>
    </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import deleteFileIcon from '../assets/delete-file.svg'
import fileLinkIcon from '../assets/file-link.svg'
import { dropIndexFor, moveId } from '../core/documents/listOrder.js'
import { t } from '../i18n/index.js'
import { useWorkspace } from '../workspace/workspaceKey.js'

const { documents, disk, confirm, toast } = useWorkspace()
const files = documents.files
const activeFileId = documents.activeFileId

const isOpen = ref(false)
const switcherRef = ref(null)
const listRef = ref(null)
const activeFile = computed(() => files.value.find((file) => file.id === activeFileId.value))

// —— 批量选择 ——
const selecting = ref(false)
const selectedIds = ref(new Set())
// 以当前文档集合过滤：别的标签页删掉的文档不再计入
const selectedFiles = computed(() => files.value.filter((file) => selectedIds.value.has(file.id)))
const allSelected = computed(() => files.value.length > 0 && selectedFiles.value.length === files.value.length)

// —— 拖拽排序 ——
// 拖拽中以 dragOrder（id 数组）驱动列表实时让位，松手才提交到 documents.move，取消则原样恢复。
const dragOrder = ref(null)
const draggingId = ref('')
const isSorting = computed(() => dragOrder.value !== null)
const canSort = computed(() => !selecting.value && files.value.length > 1)
const fileById = computed(() => new Map(files.value.map((file) => [file.id, file])))
const displayFiles = computed(() =>
    dragOrder.value ? dragOrder.value.map((id) => fileById.value.get(id)).filter(Boolean) : files.value
)

const closeMenu = () => {
    isOpen.value = false
}

const closeOnOutsideClick = (event) => {
    // 确认框打开期间（如删除确认）点它不算点外部：取消后菜单与勾选状态原样保留
    if (confirm.visible.value) return
    if (!switcherRef.value?.contains(event.target)) closeMenu()
}

const selectFile = (id) => {
    documents.select(id)
    closeMenu()
}

const handleRowClick = (id) => {
    if (selecting.value) toggleSelected(id)
    else selectFile(id)
}

// 关联本地文件的文档：删除只是移除工作区里的工作副本与文件关联（句柄清理见 fileSession），
// 磁盘源文件不受影响，文案需明确说清，避免用户误以为会删掉本地文件。
const deleteFile = async (file) => {
    const isLinked = disk.isLinked(file.id)
    const ok = await confirm.ask({
        title: isLinked ? t('fileSwitcher.remove') : t('fileSwitcher.delete'),
        message: isLinked
            ? t('fileSwitcher.confirmRemoveLinked', { name: file.name })
            : t('fileSwitcher.confirmDelete', { name: file.name }),
        confirmLabel: isLinked ? t('fileSwitcher.removeLabel') : t('fileSwitcher.deleteLabel'),
        tone: 'danger'
    })
    if (!ok) return

    documents.remove(file.id)
    closeMenu()
}

const enterSelecting = () => {
    selectedIds.value = new Set()
    selecting.value = true
}

const exitSelecting = () => {
    selecting.value = false
    selectedIds.value = new Set()
}

const toggleSelected = (id) => {
    const next = new Set(selectedIds.value)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    selectedIds.value = next
}

const toggleSelectAll = () => {
    selectedIds.value = allSelected.value ? new Set() : new Set(files.value.map((file) => file.id))
}

const deleteSelected = async () => {
    const targets = selectedFiles.value
    if (!targets.length) return

    const count = targets.length
    const linkedCount = targets.filter((file) => disk.isLinked(file.id)).length
    const notes = [t('fileSwitcher.batchConfirm', { n: count })]
    if (linkedCount) notes.push(t('fileSwitcher.batchLinkedNote', { n: linkedCount }))
    if (count === files.value.length) notes.push(t('fileSwitcher.batchAllNote'))

    const ok = await confirm.ask({
        title: t('fileSwitcher.batchTitle'),
        message: notes.join(t('fileSwitcher.noteSeparator')),
        confirmLabel: t('fileSwitcher.batchConfirmLabel', { n: count }),
        tone: 'danger'
    })
    if (!ok) return

    documents.removeMany(targets.map((file) => file.id))
    toast.show(t('fileSwitcher.batchDeleted', { n: count }), { tone: 'success' })
    closeMenu()
}

const DRAG_THRESHOLD_PX = 4 // 鼠标按下后移动超过此距离才算拖拽，否则仍是点击
const TOUCH_SLOP_PX = 8 // 触屏长按判定前移动超过此距离：视为滚动，放弃拖拽
const LONG_PRESS_MS = 350
const AUTO_SCROLL_EDGE_PX = 28 // 拖到列表上下边缘这个范围内自动滚动
const AUTO_SCROLL_MAX_STEP = 12

let pending = null // { id, pointerId, pointerType, startX, startY, lastY, timer }
let autoScrollFrame = 0
let suppressClick = false

const blockTouchScroll = (event) => {
    if (isSorting.value) event.preventDefault()
}

const blockContextMenuWhileDragging = (event) => {
    // 触屏长按会唤起系统菜单 / 文本选择，与长按拖拽冲突
    if (pending) event.preventDefault()
}

const updateDropTarget = () => {
    const list = listRef.value
    if (!list || !pending || !dragOrder.value) return

    // 用 offsetTop（不受 TransitionGroup 让位动画 transform 影响）算各行中线，避免动画过程中落点抖动
    const pointerY = pending.lastY - list.getBoundingClientRect().top + list.scrollTop
    const midpoints = [...list.querySelectorAll('.file-switcher__option')]
        .filter((element) => element.dataset.fileId !== pending.id)
        .map((element) => element.offsetTop + element.offsetHeight / 2)

    const next = moveId(dragOrder.value, pending.id, dropIndexFor(midpoints, pointerY))
    if (next !== dragOrder.value) dragOrder.value = next
}

const autoScrollStep = () => {
    autoScrollFrame = 0
    const list = listRef.value
    if (!list || !pending || !isSorting.value) return

    const rect = list.getBoundingClientRect()
    const y = pending.lastY
    const step = (depth) =>
        Math.min(AUTO_SCROLL_MAX_STEP, Math.ceil((depth / AUTO_SCROLL_EDGE_PX) * AUTO_SCROLL_MAX_STEP))
    let delta = 0
    if (y < rect.top + AUTO_SCROLL_EDGE_PX) delta = -step(rect.top + AUTO_SCROLL_EDGE_PX - y)
    else if (y > rect.bottom - AUTO_SCROLL_EDGE_PX) delta = step(y - (rect.bottom - AUTO_SCROLL_EDGE_PX))
    if (!delta) return

    const before = list.scrollTop
    list.scrollTop += delta
    if (list.scrollTop === before) return // 已到顶 / 到底

    updateDropTarget()
    autoScrollFrame = requestAnimationFrame(autoScrollStep)
}

const activateDrag = () => {
    if (!pending) return
    clearTimeout(pending.timer)
    pending.timer = null
    draggingId.value = pending.id
    dragOrder.value = files.value.map((file) => file.id)
}

const endDrag = () => {
    if (pending) clearTimeout(pending.timer)
    pending = null
    dragOrder.value = null
    draggingId.value = ''
    cancelAnimationFrame(autoScrollFrame)
    autoScrollFrame = 0
    document.removeEventListener('pointermove', handleDragMove)
    document.removeEventListener('pointerup', finishDrag)
    document.removeEventListener('pointercancel', endDrag)
    document.removeEventListener('touchmove', blockTouchScroll)
}

function handleDragMove(event) {
    if (!pending || event.pointerId !== pending.pointerId) return
    pending.lastY = event.clientY

    if (!isSorting.value) {
        const distance = Math.hypot(event.clientX - pending.startX, event.clientY - pending.startY)
        if (pending.pointerType === 'touch') {
            if (distance > TOUCH_SLOP_PX) endDrag()
            return
        }
        if (distance < DRAG_THRESHOLD_PX) return
        activateDrag()
    }

    updateDropTarget()
    if (!autoScrollFrame) autoScrollFrame = requestAnimationFrame(autoScrollStep)
}

function finishDrag(event) {
    if (!pending || event.pointerId !== pending.pointerId) return

    if (isSorting.value) {
        documents.move(pending.id, dragOrder.value.indexOf(pending.id))
        // 松手后浏览器还会补发一次 click，别让它把拖拽误当成「切换到该文档」
        suppressClick = true
        setTimeout(() => {
            suppressClick = false
        }, 0)
    }
    endDrag()
}

const startDrag = (event, id) => {
    if (!canSort.value || pending || event.button !== 0) return
    if (event.target.closest('.file-switcher__delete')) return

    pending = {
        id,
        pointerId: event.pointerId,
        pointerType: event.pointerType,
        startX: event.clientX,
        startY: event.clientY,
        lastY: event.clientY,
        timer: null
    }

    // 触屏：长按才进入拖拽，直接滑动仍是滚动列表；进入拖拽后拦截 touchmove 阻止页面滚动
    if (event.pointerType === 'touch') {
        pending.timer = setTimeout(activateDrag, LONG_PRESS_MS)
        document.addEventListener('touchmove', blockTouchScroll, { passive: false })
    }
    document.addEventListener('pointermove', handleDragMove)
    document.addEventListener('pointerup', finishDrag)
    document.addEventListener('pointercancel', endDrag)
}

const swallowClickAfterDrag = (event) => {
    if (!suppressClick) return
    suppressClick = false
    event.preventDefault()
    event.stopPropagation()
}

// 键盘排序：聚焦某篇文档后 Alt + ↑ / ↓ 上下挪一位，焦点跟随
const handleRowKeydown = async (event, id) => {
    if (!event.altKey || !canSort.value || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')) return
    event.preventDefault()

    const index = files.value.findIndex((file) => file.id === id)
    documents.move(id, index + (event.key === 'ArrowUp' ? -1 : 1))
    await nextTick()
    listRef.value?.querySelector(`[data-file-id="${CSS.escape(id)}"] .file-switcher__select`)?.focus()
}

const handleEscape = (event) => {
    // 确认框会先在自身 keydown 里处理 Esc 并 preventDefault，冒泡到这里时它已关闭，需靠 defaultPrevented 识别
    if (event.key !== 'Escape' || event.defaultPrevented || confirm.visible.value) return
    event.preventDefault()
    if (pending) endDrag()
    else if (selecting.value) exitSelecting()
    else closeMenu()
}

watch(isOpen, (open) => {
    if (open) {
        document.addEventListener('keydown', handleEscape)
        return
    }
    document.removeEventListener('keydown', handleEscape)
    endDrag()
    exitSelecting()
})

onMounted(() => {
    document.addEventListener('pointerdown', closeOnOutsideClick)
})

onBeforeUnmount(() => {
    document.removeEventListener('pointerdown', closeOnOutsideClick)
    document.removeEventListener('keydown', handleEscape)
    endDrag()
})
</script>

<style scoped>
.file-switcher {
    position: relative;
    display: inline-flex;
    align-items: center;
    flex: 1;
    min-width: 0;
    max-width: 100%;
}

.file-switcher__trigger,
.file-switcher__delete,
.file-switcher__select,
.file-switcher__footer-btn {
    font: inherit;
}

.file-switcher__trigger {
    display: inline-flex;
    align-items: center;
    width: 100%;
    height: 32px;
    gap: 8px;
    padding: 0 4px 0 0;
    border: none;
    background: transparent;
    color: var(--color-text);
    cursor: pointer;
    font-size: var(--font-size-md);
    font-weight: 650;
    transition: color var(--duration-fast) ease;
}

.file-switcher__trigger:hover {
    color: var(--color-accent);
}

.file-switcher__name {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.file-switcher__chevron {
    width: 7px;
    height: 7px;
    border-right: 1.6px solid currentColor;
    border-bottom: 1.6px solid currentColor;
    transform: translateY(-2px) rotate(45deg);
    flex-shrink: 0;
}

.file-switcher__menu {
    position: absolute;
    top: calc(100% + 6px);
    left: 0;
    z-index: var(--z-file-menu);
    display: flex;
    flex-direction: column;
    width: max-content;
    max-width: 100%;
    /* 底栏要放「全选 / 取消 / 删除 N 篇」，名字很短时菜单也不能窄到挤爆；min 兜底窄屏不溢出视口 */
    min-width: min(240px, calc(100vw - 24px));
    /* 列表区约 280px ≈ 8.75 行，露半行暗示可滚动；+ 底栏约 40px。calc 兜底防手机横屏等矮视口溢出 */
    max-height: min(320px, calc(100vh - 120px));
    overflow: hidden;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    background: var(--color-surface);
    box-shadow: var(--shadow-menu);
}

.file-switcher__list {
    /* 作为各行 offsetParent，拖拽落点按列表内坐标计算 */
    position: relative;
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    padding: 6px;
    user-select: none;
    -webkit-touch-callout: none;
}

.file-switcher__menu.is-sorting,
.file-switcher__menu.is-sorting * {
    cursor: grabbing !important;
}

.file-switcher__option {
    display: flex;
    align-items: center;
    min-height: 32px;
    border-radius: var(--radius-md);
    transition: background var(--duration-fast) ease;
}

.file-switcher__option:hover,
.file-switcher__option.is-active {
    background: var(--color-surface-soft);
}

.file-switcher__option.is-checked {
    background: var(--color-accent-soft);
}

/* 被拖拽的行：抬起感（阴影 + 实底），其余行实时让位 */
.file-switcher__option.is-dragging {
    position: relative;
    z-index: 1;
    background: var(--color-surface);
    box-shadow: var(--shadow-menu);
}

.file-switcher-move-move {
    transition: transform var(--duration-fast) ease;
}

.file-switcher__option.is-active .file-switcher__select {
    color: var(--color-accent);
    font-weight: 650;
}

.file-switcher__select {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    flex: 1;
    min-width: 0;
    height: 32px;
    padding: 0 8px;
    overflow: hidden;
    border: none;
    background: transparent;
    color: var(--color-text);
    cursor: pointer;
    font-size: var(--font-size-md);
    text-align: left;
}

/* 选择模式没有删除按钮，右侧留出与普通模式相同的呼吸位 */
.is-selecting .file-switcher__select {
    padding-right: 12px;
}

.file-switcher__select-name {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.file-switcher__checkbox {
    display: inline-grid;
    place-items: center;
    width: 14px;
    height: 14px;
    flex-shrink: 0;
    border: 1.5px solid var(--color-subtle);
    border-radius: var(--radius-sm);
    transition:
        background var(--duration-fast) ease,
        border-color var(--duration-fast) ease;
}

.file-switcher__option.is-checked .file-switcher__checkbox {
    border-color: var(--color-accent-solid);
    background: var(--color-accent-solid);
}

.file-switcher__option.is-checked .file-switcher__checkbox::after {
    content: '';
    width: 3.5px;
    height: 7px;
    border-right: 1.6px solid #ffffff;
    border-bottom: 1.6px solid #ffffff;
    transform: translateY(-1px) rotate(45deg);
}

/* 关联本地文件的标识：链形小图标，随文字颜色 */
.file-switcher__link-badge {
    width: 13px;
    height: 13px;
    flex-shrink: 0;
    background: currentColor;
    mask: var(--icon-url) center / contain no-repeat;
    -webkit-mask: var(--icon-url) center / contain no-repeat;
    opacity: 0.72;
}

.file-switcher__delete {
    width: 24px;
    height: 24px;
    margin-right: 2px;
    display: inline-grid;
    place-items: center;
    padding: 0;
    border: 1px solid transparent;
    border-radius: 5px;
    background: var(--color-surface);
    color: var(--color-subtle);
    cursor: pointer;
    transition:
        background var(--duration-fast) ease,
        border-color var(--duration-fast) ease,
        color var(--duration-fast) ease;
}

.file-switcher__delete:hover {
    border-color: color-mix(in srgb, var(--color-danger) 26%, #ffffff);
    background: var(--color-danger-soft);
    color: var(--color-danger);
}

.file-switcher__delete-icon {
    width: 16px;
    height: 16px;
    background: currentColor;
    mask: var(--icon-url) center / contain no-repeat;
    -webkit-mask: var(--icon-url) center / contain no-repeat;
}

.file-switcher__footer {
    display: flex;
    align-items: center;
    flex-shrink: 0;
    gap: 2px;
    /* 左右对称：按钮自带 8px 内边距，首尾按钮文字距菜单边缘都是 6 + 8 = 14px，与列表行文字对齐 */
    padding: 6px;
    border-top: 1px solid var(--color-border);
}

.file-switcher__hint {
    flex: 1;
    min-width: 0;
    /* 纯文字没有按钮内边距，补齐 8px 与按钮文字、列表行文字同一起点 */
    padding-left: 8px;
    overflow: hidden;
    color: var(--color-subtle);
    font-size: var(--font-size-xs);
    text-overflow: ellipsis;
    white-space: nowrap;
}

.file-switcher__hint-coarse {
    display: none;
}

@media (pointer: coarse) {
    .file-switcher__hint-fine {
        display: none;
    }

    .file-switcher__hint-coarse {
        display: inline;
    }
}

.file-switcher__footer-spacer {
    flex: 1;
}

.file-switcher__footer-btn {
    height: 26px;
    padding: 0 8px;
    flex-shrink: 0;
    border: none;
    border-radius: var(--radius-md);
    background: transparent;
    color: var(--color-muted);
    cursor: pointer;
    font-size: var(--font-size-sm);
    white-space: nowrap;
    transition:
        background var(--duration-fast) ease,
        color var(--duration-fast) ease;
}

.file-switcher__footer-btn:hover:not(:disabled) {
    background: var(--color-surface-soft);
    color: var(--color-text);
}

.file-switcher__footer-btn--danger {
    color: var(--color-danger);
}

.file-switcher__footer-btn--danger:hover:not(:disabled) {
    background: var(--color-danger-soft);
    color: var(--color-danger);
}

.file-switcher__footer-btn:disabled {
    cursor: not-allowed;
    opacity: 0.45;
}

@media (max-width: 768px) {
    .file-switcher {
        width: min(52vw, 190px);
    }
}
</style>
